// @vitest-environment node
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { matchScore } from "@/lib/match";

/**
 * Runs the real migrations on an in-memory Postgres. Only the parts that Supabase provides
 * (roles, auth.users, auth.uid, auth.jwt and storage) are stand-ins.
 */
const SUPABASE_STUBS = `
  create role anon; create role authenticated;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.user', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select jsonb_build_object('email', 'recruiter@example.com') $$;
  create table storage.buckets (id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema auth, storage to anon, authenticated;
  grant select, insert, delete on storage.objects to anon, authenticated;
`;

const file = (path: string) =>
  readFileSync(new URL(`../supabase/${path}`, import.meta.url), "utf8");

const RECRUITER = "00000000-0000-4000-9000-000000000001";
const OUTSIDER = "00000000-0000-4000-9000-000000000002";
const OPEN_JOB = "00000000-0000-4000-8000-000000000001";
const DRAFT_JOB = "00000000-0000-4000-8000-000000000003";

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUBS);
  await db.exec(file("migrations/0001_schema.sql"));
  await db.exec(file("migrations/0002_access.sql"));
  await db.exec(file("seed.sql"));
  await db.exec(`insert into auth.users values ('${RECRUITER}'), ('${OUTSIDER}');
                 insert into public.recruiters values ('${RECRUITER}');`);
}, 60_000);
afterAll(() => db.close());

async function as(role: "anon" | "authenticated" | "postgres", user = "") {
  await db.exec(`reset role; select set_config('test.user', '${user}', false); set role ${role};`);
}
beforeEach(() => as("postgres"));

const count = async (table: string) =>
  (await db.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0].n;

const apply = (values: string, columns = "job_id, full_name, email, skills") =>
  db.query(`insert into public.candidates (${columns}) values (${values})`);

describe("visitors", () => {
  beforeEach(() => as("anon"));

  it("see open roles only", async () => {
    expect(await count("public.jobs")).toBe(2);
  });

  it("can apply, but cannot read applicants", async () => {
    await apply(`'${OPEN_JOB}', 'New Person', 'new@example.com', '{react,css}'`);
    await expect(count("public.candidates")).rejects.toThrow("permission denied");
    await as("postgres");
    const { rows } = await db.query<{ stage: string; match_score: number }>(
      "select stage, match_score from public.candidates where email = 'new@example.com'",
    );
    expect(rows).toEqual([{ stage: "applied", match_score: 50 }]);
  });

  it("cannot choose their own score", async () => {
    await apply(
      `'${OPEN_JOB}', 'Cheater', 'cheat@example.com', '{}', 100`,
      "job_id, full_name, email, skills, match_score",
    );
    await as("postgres");
    const { rows } = await db.query<{ match_score: number }>(
      "select match_score from public.candidates where email = 'cheat@example.com'",
    );
    expect(rows[0].match_score).toBe(0);
  });

  it("cannot skip ahead or apply to a draft", async () => {
    await expect(
      apply(
        `'${OPEN_JOB}', 'A', 'a@example.com', '{}', 'hired'`,
        "job_id, full_name, email, skills, stage",
      ),
    ).rejects.toThrow("row-level security");
    await expect(apply(`'${DRAFT_JOB}', 'A', 'a@example.com', '{}'`)).rejects.toThrow(
      "row-level security",
    );
  });

  it("cannot tag themselves", async () => {
    await expect(
      apply(
        `'${OPEN_JOB}', 'A', 'a@example.com', '{}', '{"10 yrs exp"}'`,
        "job_id, full_name, email, skills, tags",
      ),
    ).rejects.toThrow("row-level security");
  });

  it("cannot choose the date of an application", async () => {
    await expect(
      apply(
        `'${OPEN_JOB}', 'A', 'a@example.com', '{}', '2099-01-01'`,
        "job_id, full_name, email, skills, created_at",
      ),
    ).rejects.toThrow("row-level security");
  });

  it("cannot store values the recruiter pages do not expect", async () => {
    const columns = "job_id, full_name, email, skills, screening_answers";
    const send = (name: string, skills: string, answers: string) =>
      apply(`'${OPEN_JOB}', ${name}, 'a@example.com', ${skills}, ${answers}`, columns);
    for (const [name, skills, answers] of [
      ["'   '", "'{}'", "'{}'"],
      ["repeat('a', 201)", "'{}'", "'{}'"],
      ["'A'", "'{NULL}'", "'{}'"],
      ["'A'", "'{}'", "'null'"],
      ["'A'", "'{}'", `'{"Why?": {"a": 1}}'`],
      ["'A'", "'{}'", "jsonb_build_object('Why?', repeat('a', 60000))"],
    ]) {
      await expect(send(name, skills, answers), name + skills + answers).rejects.toThrow(
        "violates check constraint",
      );
    }
    await send("'Fine Person'", "'{SQL}'", `'{"Why?": "Because."}'`);
  });

  it("can upload a resume but not list any", async () => {
    await db.query("insert into storage.objects (bucket_id, name) values ('resumes', 'a.pdf')");
    expect(await count("storage.objects")).toBe(0);
  });
});

describe("signed-in users who are not recruiters", () => {
  it("get no applicant data", async () => {
    await as("authenticated", OUTSIDER);
    for (const table of ["candidates", "reviews", "stage_changes"]) {
      expect(await count(`public.${table}`)).toBe(0);
    }
    await expect(count("public.recruiters")).rejects.toThrow("permission denied");
    const update = await db.query("update public.candidates set stage = 'hired'");
    expect(update.affectedRows).toBe(0);
  });

  it("have no more rights than a visitor", async () => {
    await db.query("insert into storage.objects (bucket_id, name) values ('resumes', 'b.pdf')");
    await as("authenticated", OUTSIDER);
    expect(await count("storage.objects")).toBe(0);
    expect(await count("public.jobs")).toBe(2);
    expect((await db.query("update public.jobs set title = 'x'")).affectedRows).toBe(0);
    expect((await db.query("delete from storage.objects")).affectedRows).toBe(0);
    await expect(
      apply(
        `'${OPEN_JOB}', 'A', 'a@example.com', '{}', 'hired'`,
        "job_id, full_name, email, skills, stage",
      ),
    ).rejects.toThrow("row-level security");
    await expect(
      db.query(`insert into public.jobs (title, department, location) values ('x', 'x', 'x')`),
    ).rejects.toThrow("row-level security");
    await as("postgres");
    const { rows } = await db.query<{ id: string }>("select id from public.candidates limit 1");
    await as("authenticated", OUTSIDER);
    await expect(
      db.query(`insert into public.reviews (candidate_id, reviewer_name, rating_technical,
                rating_communication, rating_culture) values ('${rows[0].id}', 'x', 1, 1, 1)`),
    ).rejects.toThrow("row-level security");
  });
});

describe("recruiters", () => {
  beforeEach(() => as("authenticated", RECRUITER));

  it("see drafts and applicants", async () => {
    expect(await count("public.jobs")).toBe(3);
    expect(await count("public.candidates")).toBeGreaterThanOrEqual(6);
  });

  it("can open resumes", async () => {
    await as("postgres");
    await db.query("insert into storage.objects (bucket_id, name) values ('resumes', 'c.pdf')");
    await as("authenticated", RECRUITER);
    expect(await count("storage.objects")).toBeGreaterThan(0);
  });

  it("leave a history entry when they move someone", async () => {
    await db.query("update public.candidates set stage = 'offer' where full_name = 'Alex Chen'");
    await db.query("update public.candidates set stage = 'offer' where full_name = 'Alex Chen'");
    const { rows } = await db.query("select from_stage, to_stage, actor from public.stage_changes");
    expect(rows).toEqual([
      { from_stage: "interview", to_stage: "offer", actor: "recruiter@example.com" },
    ]);
  });
});

it("scores exactly like the interface", async () => {
  const lists = [[], ["React"], ["react ", "SQL"], ["a", "b", "c"], ["A", "c", "z", "sql"]];
  for (const required of lists) {
    for (const offered of lists) {
      const { rows } = await db.query<{ score: number | null }>(
        "select public.match_score($1::text[], $2::text[]) as score",
        [required, offered],
      );
      expect(rows[0].score).toBe(matchScore(required, offered));
    }
  }
});
