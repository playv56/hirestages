import { matchScore } from "@/lib/match";
import type { Activity, Candidate, Job, Review, Stage } from "@/lib/types";

/** Invented people and roles. Emails use example.com and phone numbers use the 555-01xx range. */

export const DEMO_RECRUITER = "Riley Hayes";

const DAY = 24 * 60 * 60 * 1000;

export type DemoData = {
  jobs: Job[];
  candidates: Candidate[];
  reviews: Review[];
  activity: Activity[];
};

const JOBS: (Omit<Job, "id" | "created_at" | "type"> & { type?: Job["type"]; age: number })[] = [
  {
    title: "Senior Frontend Engineer",
    department: "Engineering",
    location: "Remote",
    type: "remote",
    description:
      "Build the web product with a small, senior team. You will own features from first sketch to release and keep the interface fast and accessible.",
    required_skills: ["React", "TypeScript", "CSS", "Testing"],
    salary_min: 90000,
    salary_max: 120000,
    status: "active",
    screening_questions: ["Which interface are you most proud of, and why?"],
    age: 41,
  },
  {
    title: "Backend Engineer",
    department: "Engineering",
    location: "Riyadh",
    description:
      "Design the services and data model behind the platform. You will work on reliability, queues and the public API.",
    required_skills: ["Python", "PostgreSQL", "Docker", "APIs", "Testing"],
    salary_min: 85000,
    salary_max: 115000,
    status: "active",
    screening_questions: ["Describe an incident you helped resolve."],
    age: 33,
  },
  {
    title: "Data Analyst",
    department: "Analytics",
    location: "Jeddah",
    description:
      "Turn product and revenue data into decisions. You will own the core dashboards and work directly with the people who use them.",
    required_skills: ["SQL", "Python", "Dashboards", "Statistics"],
    salary_min: 60000,
    salary_max: 80000,
    status: "active",
    screening_questions: ["Tell us about an analysis that changed a decision."],
    age: 27,
  },
  {
    title: "Product Designer",
    department: "Design",
    location: "Remote",
    type: "contract",
    description:
      "Lead research and interface design for the hiring workflow, from interviews with recruiters to tested prototypes.",
    required_skills: ["Figma", "User research", "Prototyping"],
    salary_min: 70000,
    salary_max: 95000,
    status: "active",
    screening_questions: ["Link one case study and tell us what you would change today."],
    age: 19,
  },
  {
    title: "DevOps Engineer",
    department: "Infrastructure",
    location: "Riyadh",
    description: "Own the cloud infrastructure, deployment pipelines and on-call process.",
    required_skills: ["AWS", "Kubernetes", "Terraform", "Linux"],
    salary_min: 95000,
    salary_max: 125000,
    status: "draft",
    screening_questions: [],
    age: 6,
  },
];

const FIRST =
  "Alex Priya Omar Sara David Elena James Nina Tom Rita Lina Marcus Hana Yusuf Clara Noah Aisha Leo Maya Daniel".split(
    " ",
  );
const LAST =
  "Chen Raman Haddad Okonkwo Kim Rossi Whitaker Patel Nguyen Alvarez Berg Johnson Sato Karim Weber Silva Farouk Novak Costa Moreau".split(
    " ",
  );
const EXTRA_SKILLS = ["Git", "Communication", "Mentoring", "Agile", "Documentation", "Go", "Figma"];

const EXTRA_TAGS = ["Design systems", "Lead", "Fintech", "Startup", "Perf", "Mentor"];

const STAGE_PLAN: [Stage, number][] = [
  ["sourced", 5],
  ["applied", 13],
  ["screening", 8],
  ["interview", 6],
  ["offer", 3],
  ["hired", 4],
  ["rejected", 7],
];

const PATH: Stage[] = ["applied", "screening", "interview", "offer", "hired"];

/** Two in three demo applicants answered the screening question. */
function answersFor(job: Job, index: number): Record<string, string> {
  if (index % 3 === 2) return {};
  const answers = [
    "I led one from first sketch to release last year. The hardest part was agreeing on what to leave out.",
    "I can share the full story in a call. In short: we measured first, changed one thing, and measured again.",
  ];
  return Object.fromEntries(job.screening_questions.map((q) => [q, answers[index % 2]]));
}

/** Small seeded generator, so everyone sees the same demo and tests can rely on it. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDemoData(now = Date.now()): DemoData {
  const next = random(7);
  const at = (days: number) => new Date(now - days * DAY).toISOString();

  const jobs: Job[] = JOBS.map(({ age, type = "full_time", ...job }, i) => ({
    ...job,
    type,
    id: `job-${i + 1}`,
    created_at: at(age),
  }));

  const open = jobs.filter((job) => job.status === "active");
  const activity: Activity[] = [];
  const candidates: Candidate[] = STAGE_PLAN.flatMap(([stage, count]) =>
    Array.from({ length: count }, () => stage),
  ).map((stage, i) => {
    const job = open[Math.floor(next() * open.length)];
    // People who got further tend to cover more of the required skills.
    const strength =
      { sourced: 0.6, applied: 0.55, screening: 0.75, rejected: 0.35 }[stage as string] ?? 0.9;
    const skills = job.required_skills.filter(() => next() < strength);
    skills.push(EXTRA_SKILLS[Math.floor(next() * EXTRA_SKILLS.length)]);

    const jobAge = (now - Date.parse(job.created_at)) / DAY;
    const steps = stage === "rejected" ? 1 : Math.max(0, PATH.indexOf(stage));
    const age = steps * 3 + next() * Math.max(1, jobAge - steps * 3 - 1);

    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 7 + Math.floor(i / FIRST.length)) % LAST.length];
    const id = `candidate-${i + 1}`;

    const route: Stage[] =
      stage === "rejected" ? ["applied", "rejected"] : PATH.slice(0, steps + 1);
    for (let step = 1; step < route.length; step++) {
      activity.push({
        id: `activity-${activity.length + 1}`,
        candidate_id: id,
        from_stage: route[step - 1],
        to_stage: route[step],
        actor: DEMO_RECRUITER,
        created_at: at(age - step * 2.5),
      });
    }

    const uniqueSkills = [...new Set(skills)];
    const tags = [`${2 + ((i * 5) % 9)} yrs exp`];
    if (i % 3 === 0) tags.push(EXTRA_TAGS[(i / 3) % EXTRA_TAGS.length]);
    return {
      id,
      job_id: job.id,
      full_name: `${first} ${last}`,
      email: `${first}.${last}@example.com`.toLowerCase(),
      phone: `+1 202 555 01${String(i % 100).padStart(2, "0")}`,
      resume_path: null,
      stage,
      match_score: matchScore(job.required_skills, uniqueSkills),
      skills: uniqueSkills,
      tags,
      screening_answers: answersFor(job, i),
      created_at: at(age),
    };
  });

  const reviews: Review[] = candidates
    .filter((c) => ["interview", "offer", "hired"].includes(c.stage))
    .map((c, i) => ({
      id: `review-${i + 1}`,
      candidate_id: c.id,
      reviewer_name: ["Dana", "Sami", "Iris"][i % 3],
      rating_technical: 3 + (i % 3),
      rating_communication: 5 - (i % 2),
      rating_culture: 4,
      feedback: [
        "Explained the trade-offs clearly and asked good questions.",
        "Strong technical answers. Check experience with larger teams.",
        "Structured approach to the exercise and open to feedback.",
      ][i % 3],
      created_at: at(1 + (i % 4)),
    }));

  return { jobs, candidates, reviews, activity };
}
