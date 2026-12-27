import { createClient } from "@supabase/supabase-js";
import type { Activity, Candidate, Job, Review } from "@/lib/types";
import type { Store } from "./store";

const RESUME_LINK_SECONDS = 300;

function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

/** Access rules live in the database (see supabase/migrations), not in this file. */
export function createSupabaseStore(url: string, publishableKey: string): Store {
  const client = createClient(url, publishableKey);
  const newestFirst = { ascending: false };

  return {
    mode: "supabase",
    listJobs: async () =>
      check(await client.from("jobs").select("*").order("created_at", newestFirst)) as Job[],
    async createJob(job) {
      check(await client.from("jobs").insert(job));
    },
    async setJobStatus(id, status) {
      check(await client.from("jobs").update({ status }).eq("id", id));
    },
    listCandidates: async () =>
      check(
        await client.from("candidates").select("*").order("created_at", newestFirst),
      ) as Candidate[],
    async moveCandidate(id, stage) {
      // A database trigger records the move in stage_changes.
      check(await client.from("candidates").update({ stage }).eq("id", id));
    },
    async apply({ resume, ...application }) {
      let resume_path: string | null = null;
      if (resume) {
        resume_path = `${crypto.randomUUID()}.pdf`;
        check(
          await client.storage
            .from("resumes")
            .upload(resume_path, resume, { contentType: "application/pdf" }),
        );
      }
      // Applicants cannot read candidates, so the new row must not be selected back.
      check(await client.from("candidates").insert({ ...application, resume_path }));
    },
    async resumeUrl(candidate) {
      if (!candidate.resume_path) return null;
      const link = check(
        await client.storage
          .from("resumes")
          .createSignedUrl(candidate.resume_path, RESUME_LINK_SECONDS),
      );
      return link?.signedUrl ?? null;
    },
    listReviews: async (id) =>
      check(
        await client
          .from("reviews")
          .select("*")
          .eq("candidate_id", id)
          .order("created_at", newestFirst),
      ) as Review[],
    async addReview(review) {
      check(await client.from("reviews").insert(review));
    },
    listActivity: async (id) =>
      check(
        await client
          .from("stage_changes")
          .select("*")
          .eq("candidate_id", id)
          .order("created_at", newestFirst),
      ) as Activity[],
    listHires: async () =>
      check(
        await client
          .from("stage_changes")
          .select("*")
          .eq("to_stage", "hired")
          .order("created_at", newestFirst),
      ) as Activity[],
    auth: {
      onChange(listener) {
        const { data } = client.auth.onAuthStateChange((_event, session) =>
          listener(session?.user.email ?? null),
        );
        return () => data.subscription.unsubscribe();
      },
      async signIn(email, password) {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message);
      },
      async signOut() {
        const { error } = await client.auth.signOut();
        if (error) throw new Error(error.message);
      },
    },
  };
}
