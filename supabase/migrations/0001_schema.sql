-- Tables, the match score and the stage history.

create type public.job_status as enum ('draft', 'active', 'closed');
create type public.job_type as enum ('full_time', 'part_time', 'contract', 'remote', 'internship');
create type public.candidate_stage as enum
  ('sourced', 'applied', 'screening', 'interview', 'offer', 'hired', 'rejected');

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (title <> ''),
  department text not null,
  location text not null,
  type public.job_type not null default 'full_time',
  description text not null default '',
  required_skills text[] not null default '{}',
  salary_min integer check (salary_min >= 0),
  salary_max integer,
  status public.job_status not null default 'draft',
  screening_questions jsonb not null default '[]',
  created_at timestamptz not null default now(),
  check (salary_max >= salary_min)
);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  full_name text not null check (trim(full_name) <> '' and length(full_name) <= 200),
  email text not null check (email like '%_@_%' and length(email) <= 320),
  phone text check (length(phone) <= 50),
  resume_path text,
  stage public.candidate_stage not null default 'applied',
  match_score integer,
  skills text[] not null default '{}'
    check (array_position(skills, null) is null and cardinality(skills) <= 100),
  tags text[] not null default '{New}',
  -- Visitors write this column, so only question-and-answer text of a sane size is accepted.
  screening_answers jsonb not null default '{}' check (
    jsonb_typeof(screening_answers) = 'object'
    and not jsonb_path_exists(screening_answers, '$.* ? (@.type() != "string")')
    and length(screening_answers::text) <= 50000
  ),
  created_at timestamptz not null default now()
);
create index candidates_job_id_idx on public.candidates (job_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  reviewer_name text not null,
  rating_technical integer not null check (rating_technical between 1 and 5),
  rating_communication integer not null check (rating_communication between 1 and 5),
  rating_culture integer not null check (rating_culture between 1 and 5),
  feedback text not null default '',
  created_at timestamptz not null default now()
);
create index reviews_candidate_id_idx on public.reviews (candidate_id);

create table public.stage_changes (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  from_stage public.candidate_stage not null,
  to_stage public.candidate_stage not null,
  actor text not null,
  created_at timestamptz not null default now()
);
create index stage_changes_candidate_id_idx on public.stage_changes (candidate_id);

-- Share of required skills the candidate has. Mirrors src/lib/match.ts.
create function public.match_score(required text[], offered text[])
returns integer
language sql immutable
set search_path = ''
as $$
  select case
    when count(*) = 0 then null
    else round(100.0 * count(*) filter (
      where lower(trim(r)) in (select lower(trim(o)) from unnest(offered) as o)
    ) / count(*))::integer
  end
  from unnest(required) as r;
$$;

-- The score is always calculated here, so an applicant cannot send their own.
create function public.set_match_score()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  select public.match_score(j.required_skills, new.skills)
    into new.match_score
    from public.jobs as j
    where j.id = new.job_id;
  return new;
end;
$$;

create trigger candidates_match_score
  before insert or update of skills, job_id, match_score on public.candidates
  for each row execute function public.set_match_score();

create function public.log_stage_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.stage_changes (candidate_id, from_stage, to_stage, actor)
  values (new.id, old.stage, new.stage, coalesce(auth.jwt() ->> 'email', 'system'));
  return new;
end;
$$;

create trigger candidates_stage_change
  after update of stage on public.candidates
  for each row
  when (old.stage is distinct from new.stage)
  execute function public.log_stage_change();
