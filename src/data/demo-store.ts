import { matchScore } from "@/lib/match";
import { createDemoData, DEMO_RECRUITER, type DemoData } from "./demo-data";
import type { Store } from "./store";

const KEY = "hirestages-demo";
const LISTS = ["jobs", "candidates", "reviews", "activity"] as const;

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

/** Keeps everything in the browser, so the app can be tried without an account or a server. */
export function createDemoStore(storage: Storage | null): Store {
  let data = load();
  // PDFs are too large for localStorage, so uploads last until the page is reloaded.
  const resumes = new Map<string, File>();

  function load(): DemoData {
    try {
      const saved = storage?.getItem(KEY);
      const parsed = saved ? (JSON.parse(saved) as Partial<DemoData> | null) : null;
      if (parsed && LISTS.every((list) => Array.isArray(parsed[list]))) return parsed as DemoData;
    } catch {
      // Blocked or damaged storage falls back to fresh sample data.
    }
    return createDemoData();
  }

  function save() {
    try {
      storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage is full or blocked. Changes still last for this visit.
    }
  }

  const stamp = () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() });
  const newestFirst = <T extends { created_at: string }>(items: T[]) =>
    [...items].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return {
    mode: "demo",
    listJobs: async () => newestFirst(data.jobs),
    async createJob(job) {
      data = { ...data, jobs: [...data.jobs, { ...job, ...stamp() }] };
      save();
    },
    async setJobStatus(id, status) {
      data = { ...data, jobs: data.jobs.map((j) => (j.id === id ? { ...j, status } : j)) };
      save();
    },
    listCandidates: async () => newestFirst(data.candidates),
    async moveCandidate(id, stage) {
      const candidate = data.candidates.find((c) => c.id === id);
      if (!candidate) throw new Error("This candidate no longer exists.");
      if (candidate.stage === stage) return;
      data = {
        ...data,
        candidates: data.candidates.map((c) => (c.id === id ? { ...c, stage } : c)),
        activity: [
          ...data.activity,
          {
            ...stamp(),
            candidate_id: id,
            from_stage: candidate.stage,
            to_stage: stage,
            actor: DEMO_RECRUITER,
          },
        ],
      };
      save();
    },
    async apply({ resume, ...application }) {
      const job = data.jobs.find((j) => j.id === application.job_id);
      if (job?.status !== "active") throw new Error("This role is no longer open.");
      const base = stamp();
      if (resume) resumes.set(base.id, resume);
      data = {
        ...data,
        candidates: [
          ...data.candidates,
          {
            ...base,
            ...application,
            phone: application.phone || null,
            resume_path: resume?.name ?? null,
            stage: "applied",
            tags: ["New"],
            match_score: matchScore(job.required_skills, application.skills),
          },
        ],
      };
      save();
    },
    async resumeUrl(candidate) {
      const file = resumes.get(candidate.id);
      return file ? URL.createObjectURL(file) : null;
    },
    listReviews: async (id) => newestFirst(data.reviews.filter((r) => r.candidate_id === id)),
    async addReview(review) {
      data = { ...data, reviews: [...data.reviews, { ...review, ...stamp() }] };
      save();
    },
    listActivity: async (id) => newestFirst(data.activity.filter((a) => a.candidate_id === id)),
    listHires: async () => newestFirst(data.activity.filter((a) => a.to_stage === "hired")),
    async reset() {
      data = createDemoData();
      resumes.clear();
      save();
    },
  };
}
