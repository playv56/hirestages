import { describe, expect, it } from "vitest";
import { createDemoData } from "@/data/demo-data";
import { createDemoStore } from "@/data/demo-store";
import { addedInLastDays, initials, salaryRange, startOfMonth, startOfQuarter } from "@/lib/format";
import { compareSkills, matchScore, parseSkills } from "@/lib/match";
import { careersName } from "@/lib/settings";
import { summarize } from "@/lib/summary";
import { nextStage, type Application, type Candidate, type Job } from "@/lib/types";

const NOW = Date.UTC(2026, 0, 31);
const daysAgo = (days: number) => ({ created_at: new Date(NOW - days * 86_400_000).toISOString() });

describe("skill matching", () => {
  it("ignores case and surrounding spaces", () => {
    expect(compareSkills(["React", "SQL"], [" react "])).toEqual({
      matched: ["React"],
      missing: ["SQL"],
    });
  });

  it("scores the share of required skills", () => {
    expect(matchScore(["a", "b", "c"], ["A", "c", "z"])).toBe(67);
    expect(matchScore(["a"], [])).toBe(0);
    expect(matchScore([], ["a"])).toBeNull();
  });

  it("cleans a typed list", () => {
    expect(parseSkills("React, , SQL,react\nGo")).toEqual(["React", "SQL", "Go"]);
  });
});

describe("formatting", () => {
  it("handles names and partial salaries", () => {
    expect(initials("  Sara  Okonkwo Lee")).toBe("SO");
    const job = { salary_min: 90_000, salary_max: null } as Job;
    expect(salaryRange(job)).toBe("From $90k");
    expect(salaryRange({ ...job, salary_max: 120_000 })).toBe("$90k–$120k");
    expect(salaryRange({ ...job, salary_min: null })).toBeNull();
  });

  it("counts what is new in a period", () => {
    const items = [daysAgo(0), daysAgo(6), daysAgo(8), daysAgo(40)];
    expect(addedInLastDays(items, 7, NOW)).toBe(2);
    const may = new Date(2026, 4, 20, 13);
    expect(new Date(startOfMonth(may))).toEqual(new Date(2026, 4, 1));
    expect(new Date(startOfQuarter(may))).toEqual(new Date(2026, 3, 1));
  });
});

describe("candidate summary", () => {
  const job = {
    title: "Analyst",
    required_skills: ["SQL", "Python"],
    screening_questions: ["Why?"],
  } as Job;
  const candidate = {
    skills: ["sql", "Git"],
    screening_answers: {},
    resume_path: null,
  } as unknown as Candidate;

  it("states only what the application contains", () => {
    const { summary, strengths, watchOuts } = summarize(candidate, job);
    expect(summary).toBe("Lists 1 of the 2 skills required for Analyst: SQL. Not listed: Python.");
    expect(strengths).toEqual(["Lists SQL, which the role requires.", "Also brings Git."]);
    expect(watchOuts).toEqual([
      "Python is required but not listed.",
      "No resume uploaded.",
      "Screening questions not answered.",
    ]);
  });

  it("handles a removed job and a job without requirements", () => {
    expect(summarize(candidate, undefined).summary).toContain("was removed");
    expect(summarize(candidate, { ...job, required_skills: [] }).summary).toContain("no score");
  });
});

it("names the careers page after the company", () => {
  expect(careersName("HireStages Inc.")).toBe("HireStages Careers");
  expect(careersName("Northwind")).toBe("Northwind Careers");
});

it("walks the hiring stages in order and stops at the end", () => {
  expect(nextStage("applied")).toBe("screening");
  expect(nextStage("offer")).toBe("hired");
  expect(nextStage("hired")).toBeNull();
  expect(nextStage("rejected")).toBeNull();
});

describe("demo data", () => {
  const data = createDemoData(NOW);

  it("is repeatable and internally consistent", () => {
    expect(createDemoData(NOW)).toEqual(data);
    expect(new Set(data.candidates.map((c) => c.email)).size).toBe(data.candidates.length);
    for (const candidate of data.candidates) {
      const job = data.jobs.find((j) => j.id === candidate.job_id)!;
      expect(candidate.match_score).toBe(matchScore(job.required_skills, candidate.skills));
      expect(candidate.created_at >= job.created_at).toBe(true);
      expect(Date.parse(candidate.created_at)).toBeLessThanOrEqual(NOW);
      const last = data.activity.filter((a) => a.candidate_id === candidate.id).at(-1);
      if (last) expect(last.to_stage).toBe(candidate.stage);
    }
    for (const entry of data.activity) expect(Date.parse(entry.created_at)).toBeLessThan(NOW);
  });

  it("uses only reserved contact details", () => {
    for (const { email, phone } of data.candidates) {
      expect(email).toMatch(/@example\.com$/);
      expect(phone).toMatch(/^\+1 202 555 01\d\d$/);
    }
  });
});

describe("demo store", () => {
  const memory = () => {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
    };
  };
  const application: Application = {
    job_id: "job-1",
    full_name: "Test Person",
    email: "test@example.com",
    phone: "",
    skills: ["react", "css"],
    screening_answers: {},
    resume: null,
  };

  it("keeps an application after a reload", async () => {
    const storage = memory();
    await createDemoStore(storage).apply(application);
    const [newest] = await createDemoStore(storage).listCandidates();
    expect(newest).toMatchObject({ full_name: "Test Person", stage: "applied", match_score: 50 });
  });

  it("refuses applications to a role that is not open", async () => {
    const store = createDemoStore(memory());
    await store.setJobStatus("job-1", "closed");
    await expect(store.apply(application)).rejects.toThrow("no longer open");
  });

  it("records each move once", async () => {
    const store = createDemoStore(memory());
    await store.apply(application);
    const [{ id }] = await store.listCandidates();
    await store.moveCandidate(id, "screening");
    await store.moveCandidate(id, "screening");
    expect(await store.listActivity(id)).toMatchObject([
      { from_stage: "applied", to_stage: "screening" },
    ]);
  });

  it("lists hires, newest first", async () => {
    const store = createDemoStore(memory());
    const before = await store.listHires();
    await store.apply(application);
    const [{ id }] = await store.listCandidates();
    await store.moveCandidate(id, "hired");
    const after = await store.listHires();
    expect(after).toHaveLength(before.length + 1);
    expect(after[0].candidate_id).toBe(id);
  });

  it("starts fresh when the saved data is damaged or storage is blocked", async () => {
    for (const saved of ["{oops", "{}", "null", "[]", '{"jobs":[]}']) {
      const damaged = { getItem: () => saved, setItem: () => {} };
      expect((await createDemoStore(damaged).listJobs()).length, saved).toBe(5);
    }
    expect((await createDemoStore(null).listJobs()).length).toBe(5);
  });
});
