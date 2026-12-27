# HireStages

An applicant tracking system. Recruiters publish jobs, move candidates through a hiring pipeline and record interview reviews. Applicants use a public careers page.

![Dashboard with pipeline totals and top candidates](docs/screenshots/dashboard.png)

## Run it

You need Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Open the address it prints. The app starts with sample data and keeps your changes in the browser, so no account or server is needed. Every person in the sample data is invented.

## What it does

- **Dashboard.** Open roles, candidates in the pipeline, recent changes, the best matches and the newest jobs. Every figure is counted from the stored data.
- **Pipeline board.** Drag a card between seven stages, or open it and use Advance and Reject. Each move is recorded under Activity.
- **Skill match.** The score is the share of a job's required skills that the applicant listed. The candidate drawer names what is there and what is missing. No AI model is involved.
- **Jobs.** Post a job in three steps, filter the list as cards or a table, and click a status badge to publish, close or reopen a job.
- **Careers pages.** Visitors see open roles and apply with their skills, answers to screening questions and a PDF resume.
- **Scorecards.** Interviewers rate technical skill, communication and culture fit, and leave written feedback.
- **Search and notifications.** The top bar finds jobs and candidates. The bell lists applications from the last seven days.

| Pipeline board                                                     | Candidate drawer                                                              |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| ![Candidate cards in stage columns](docs/screenshots/pipeline.png) | ![Skills found and missing for one candidate](docs/screenshots/candidate.png) |

| Jobs                                                 | Application form                                                           |
| ---------------------------------------------------- | -------------------------------------------------------------------------- |
| ![Job cards with filters](docs/screenshots/jobs.png) | ![Public job page with the application form](docs/screenshots/careers.png) |

The options on the Settings page are kept in the browser, also when a database is connected.

## Connect a database

The demo is enough to look around. To share data between people, connect a [Supabase](https://supabase.com) project:

1. Run the two files in `supabase/migrations` in order, in the SQL editor. `supabase/seed.sql` adds sample rows and is optional.
2. Copy `.env.example` to `.env` and fill in the project URL and the publishable key.
3. In Supabase, turn off public sign-ups and add your recruiters as users.
4. Give each recruiter access:

   ```sql
   insert into public.recruiters (user_id)
   select id from auth.users where email = 'person@example.com';
   ```

The recruiter pages then ask for an email and password. The careers page stays public.

The access rules live in the database, not in the interface:

- Visitors can read open jobs and submit an application. They cannot read applicants or list resumes.
- A signed-in account that is not a recruiter sees no applicant data.
- The database calculates the match score, so an applicant cannot send their own.
- Resumes are in a private bucket and open through links that expire after five minutes.

There is no limit on how many applications one visitor can send. Add a captcha or a rate limit before you put the careers page on a public address.

## Tests

```bash
npm test
npm run lint
npm run format:check
npm run build
```

The database tests run the real migrations on an in-memory Postgres ([PGlite](https://pglite.dev)) and check each rule above except the bucket settings and expiring links, which belong to Supabase Storage. They have not been run against a hosted Supabase project.

## How it is organised

```
src/
  data/         One Store interface with two versions: browser demo and Supabase
  lib/          Skill matching, formatting and types
  pages/        One file per page
  components/   Shared parts; ui/ holds shadcn/ui components
supabase/       Schema, access rules and sample rows
tests/          Logic, interface and database tests
```

The pages only know the `Store` interface, so the demo and the real database run the same screens.

## Stack

React 19, TypeScript, Vite, TanStack Router and Query, Tailwind CSS, shadcn/ui, Recharts and Supabase.

## License

[MIT](LICENSE)
