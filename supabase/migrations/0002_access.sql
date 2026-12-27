-- Who can do what. Visitors see open roles and can apply. Only listed recruiters see applicants.

create table public.recruiters (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create function public.is_recruiter()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.recruiters where user_id = auth.uid());
$$;

alter table public.jobs enable row level security;
alter table public.candidates enable row level security;
alter table public.reviews enable row level security;
alter table public.stage_changes enable row level security;
alter table public.recruiters enable row level security;  -- No policy: nobody reads it from the browser.

grant select on public.jobs to anon, authenticated;
grant insert, update, delete on public.jobs to authenticated;
grant insert on public.candidates to anon, authenticated;
grant select, update, delete on public.candidates to authenticated;
grant select, insert, delete on public.reviews to authenticated;
grant select on public.stage_changes to authenticated;

create policy "Anyone can see open roles" on public.jobs
  for select using (status = 'active');
create policy "Recruiters manage jobs" on public.jobs
  for all to authenticated
  using (public.is_recruiter()) with check (public.is_recruiter());

create policy "Anyone can apply to an open role" on public.candidates
  for insert to anon, authenticated
  with check (
    stage = 'applied'
    and created_at = now()
    and tags = '{New}'
    and exists (select 1 from public.jobs as j where j.id = job_id and j.status = 'active')
  );
create policy "Recruiters manage candidates" on public.candidates
  for all to authenticated
  using (public.is_recruiter()) with check (public.is_recruiter());

create policy "Recruiters manage reviews" on public.reviews
  for all to authenticated
  using (public.is_recruiter()) with check (public.is_recruiter());

create policy "Recruiters read the stage history" on public.stage_changes
  for select to authenticated
  using (public.is_recruiter());

-- Private bucket: applicants can add a PDF, only recruiters can open one.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf']);

create policy "Anyone can upload a resume" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'resumes');
create policy "Recruiters read resumes" on storage.objects
  for select to authenticated
  using (bucket_id = 'resumes' and public.is_recruiter());
create policy "Recruiters delete resumes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'resumes' and public.is_recruiter());
