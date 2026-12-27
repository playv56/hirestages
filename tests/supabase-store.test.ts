import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSupabaseStore } from "@/data/supabase-store";
import type { Candidate } from "@/lib/types";

/** Records what the real Supabase client sends. No project is contacted. */
type Sent = { method: string; path: string; query: URLSearchParams; body: unknown };
let sent: Sent[];
let reply: { status: number; body: unknown };

beforeEach(() => {
  sent = [];
  reply = { status: 200, body: [] };
  vi.stubGlobal("fetch", async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    sent.push({
      method: init.method ?? "GET",
      path: url.pathname,
      query: url.searchParams,
      body: typeof init.body === "string" ? JSON.parse(init.body) : init.body,
    });
    return new Response(JSON.stringify(reply.body), {
      status: reply.status,
      headers: { "content-type": "application/json" },
    });
  });
});
afterEach(() => vi.unstubAllGlobals());

const store = () => createSupabaseStore("https://project.example.com", "publishable-key");
const application = {
  job_id: "job-1",
  full_name: "Test Person",
  email: "test@example.com",
  phone: "",
  skills: ["React"],
  screening_answers: {},
};

it("moves a candidate by changing only the stage", async () => {
  await store().moveCandidate("c-1", "offer");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    method: "PATCH",
    path: "/rest/v1/candidates",
    body: { stage: "offer" },
  });
  expect(sent[0].query.get("id")).toBe("eq.c-1");
});

it("uploads the resume first and stores its path with the application", async () => {
  reply.body = { Id: "1", Key: "resumes/x.pdf" };
  const resume = new File(["%PDF-"], "my resume.pdf", { type: "application/pdf" });
  await store().apply({ ...application, resume });
  expect(sent.map((s) => s.method)).toEqual(["POST", "POST"]);
  expect(sent[0].path).toMatch(/^\/storage\/v1\/object\/resumes\/[0-9a-f-]{36}\.pdf$/);
  expect(sent[1].path).toBe("/rest/v1/candidates");
  expect(sent[1].body).toEqual({
    ...application,
    resume_path: sent[0].path.split("/").at(-1),
  });
  // Applicants cannot read candidates, so nothing may be selected back.
  expect(sent[1].query.has("select")).toBe(false);
});

it("reads the newest reviews of one candidate", async () => {
  reply.body = [{ id: "r-1" }];
  expect(await store().listReviews("c-1")).toEqual([{ id: "r-1" }]);
  expect(sent[0].path).toBe("/rest/v1/reviews");
  expect(sent[0].query.get("candidate_id")).toBe("eq.c-1");
  expect(sent[0].query.get("order")).toBe("created_at.desc");
});

it("asks only for moves into the hired stage", async () => {
  await store().listHires();
  expect(sent[0].path).toBe("/rest/v1/stage_changes");
  expect(sent[0].query.get("to_stage")).toBe("eq.hired");
});

it("asks for a resume link that lasts five minutes", async () => {
  reply.body = { signedURL: "/object/sign/resumes/a.pdf?token=t" };
  const url = await store().resumeUrl({ resume_path: "a.pdf" } as Candidate);
  expect(url).toContain("/object/sign/resumes/a.pdf?token=t");
  expect(sent[0].body).toMatchObject({ expiresIn: 300 });
  expect(await store().resumeUrl({ resume_path: null } as Candidate)).toBeNull();
});

it("passes on what the database refused", async () => {
  reply = { status: 403, body: { message: "new row violates row-level security policy" } };
  await expect(store().createJob({} as never)).rejects.toThrow("row-level security");
});
