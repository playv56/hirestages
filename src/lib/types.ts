export const STAGES = [
  { key: "sourced", label: "Sourced", tone: "bg-slate-100 text-slate-700 border-slate-200" },
  { key: "applied", label: "Applied", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  { key: "screening", label: "Screening", tone: "bg-violet-50 text-violet-700 border-violet-200" },
  { key: "interview", label: "Interview", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { key: "offer", label: "Offer", tone: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200" },
  { key: "hired", label: "Hired", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { key: "rejected", label: "Rejected", tone: "bg-rose-50 text-rose-700 border-rose-200" },
] as const;

export type Stage = (typeof STAGES)[number]["key"];

export const JOB_TYPES = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  remote: "Remote",
  internship: "Internship",
} as const;

export type JobType = keyof typeof JOB_TYPES;
export type JobStatus = "draft" | "active" | "closed";

export type Job = {
  id: string;
  title: string;
  department: string;
  location: string;
  type: JobType;
  description: string;
  required_skills: string[];
  salary_min: number | null;
  salary_max: number | null;
  status: JobStatus;
  screening_questions: string[];
  created_at: string;
};

export type NewJob = Omit<Job, "id" | "created_at">;

export type Candidate = {
  id: string;
  job_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  resume_path: string | null;
  stage: Stage;
  match_score: number | null;
  skills: string[];
  tags: string[];
  screening_answers: Record<string, string>;
  created_at: string;
};

export type Application = {
  job_id: string;
  full_name: string;
  email: string;
  phone: string;
  skills: string[];
  screening_answers: Record<string, string>;
  resume: File | null;
};

export type Review = {
  id: string;
  candidate_id: string;
  reviewer_name: string;
  rating_technical: number;
  rating_communication: number;
  rating_culture: number;
  feedback: string;
  created_at: string;
};

export type NewReview = Omit<Review, "id" | "created_at">;

export type Activity = {
  id: string;
  candidate_id: string;
  from_stage: Stage;
  to_stage: Stage;
  actor: string;
  created_at: string;
};

export const stageInfo = (stage: Stage) => STAGES.find((s) => s.key === stage)!;

/** Hired and rejected candidates need no further action. */
export const isOpen = (candidate: Candidate) =>
  candidate.stage !== "hired" && candidate.stage !== "rejected";

/** The stage that follows in a normal process, or null at the end of it. */
export function nextStage(stage: Stage): Stage | null {
  if (stage === "hired" || stage === "rejected") return null;
  return STAGES[STAGES.findIndex((s) => s.key === stage) + 1].key;
}
