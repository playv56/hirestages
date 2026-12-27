import { createContext, useContext } from "react";
import type {
  Activity,
  Application,
  Candidate,
  Job,
  JobStatus,
  NewJob,
  NewReview,
  Review,
  Stage,
} from "@/lib/types";

/** What the interface needs from a backend. The demo and Supabase each provide one. */
export interface Store {
  mode: "demo" | "supabase";
  listJobs(): Promise<Job[]>;
  createJob(job: NewJob): Promise<void>;
  setJobStatus(id: string, status: JobStatus): Promise<void>;
  listCandidates(): Promise<Candidate[]>;
  moveCandidate(id: string, stage: Stage): Promise<void>;
  apply(application: Application): Promise<void>;
  /** A temporary link to the uploaded PDF, or null when there is none to show. */
  resumeUrl(candidate: Candidate): Promise<string | null>;
  listReviews(candidateId: string): Promise<Review[]>;
  addReview(review: NewReview): Promise<void>;
  listActivity(candidateId: string): Promise<Activity[]>;
  /** Every move into the hired stage, newest first. */
  listHires(): Promise<Activity[]>;
  /** Only the demo can be reset. */
  reset?(): Promise<void>;
  /** Only a real backend needs sign-in. */
  auth?: {
    onChange(listener: (email: string | null) => void): () => void;
    signIn(email: string, password: string): Promise<void>;
    signOut(): Promise<void>;
  };
}

export const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreContext");
  return store;
}
