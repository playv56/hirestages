import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/sonner";
import { createDemoStore } from "@/data/demo-store";
import { StoreContext, type Store } from "@/data/store";
import { resetSettings } from "@/lib/settings";
import { createAppRouter } from "@/router";

// jsdom has no layout engine, so these browser features need stand-ins.
beforeEach(() => {
  resetSettings();
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = () => false;
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

function open(path: string, store: Store = createDemoStore(null)) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  render(
    <StoreContext.Provider value={store}>
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router as never} />
        <Toaster />
      </QueryClientProvider>
    </StoreContext.Provider>,
  );
  return { store, router, user: userEvent.setup() };
}

it("shows dashboard totals and changes from the data", async () => {
  const { store } = open("/");
  const candidates = await store.listCandidates();
  const running = candidates.filter((c) => c.stage !== "hired" && c.stage !== "rejected");
  await screen.findByText(`${running.length} candidates in your pipeline`);
  const week = candidates.filter((c) => Date.now() - Date.parse(c.created_at) < 7 * 86_400_000);
  const card = screen.getAllByText("Candidates").at(-1)!.parentElement!;
  expect(card.textContent).toBe(`Candidates${candidates.length}+${week.length} this week`);
});

it("counts a hire made today in this month", async () => {
  const store = createDemoStore(null);
  const candidate = (await store.listCandidates()).find((c) => c.stage === "offer")!;
  const start = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  await store.moveCandidate(candidate.id, "hired");
  const hires = (await store.listHires()).filter((h) => Date.parse(h.created_at) >= start);
  open("/", store);
  await screen.findByText(`+${hires.length} this month`);
});

it("collapses the sidebar and keeps it collapsed on the next page", async () => {
  const { user } = open("/");
  await user.click(await screen.findByRole("button", { name: "Collapse sidebar" }));
  await user.click(
    within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Jobs" }),
  );
  await screen.findByRole("heading", { name: "Jobs", level: 1 });
  screen.getByRole("button", { name: "Expand sidebar" });
});

it("finds jobs and candidates from the top bar", async () => {
  const { store, router, user } = open("/analytics");
  const candidate = (await store.listCandidates())[0];
  const search = await screen.findByLabelText("Search jobs and candidates");
  await user.type(search, candidate.email);
  await user.click(await screen.findByRole("button", { name: new RegExp(candidate.full_name) }));
  const panel = await screen.findByRole("dialog");
  within(panel).getByRole("heading", { name: candidate.full_name });
  expect(router.state.location.search).toEqual({ candidate: candidate.id });
  await user.keyboard("{Escape}");
  await user.type(search, "data analyst{Enter}");
  expect(((await screen.findByLabelText("Search job title")) as HTMLInputElement).value).toBe(
    "Data Analyst",
  );
});

it("lists this week's applications under the bell and clears the dot", async () => {
  const store = createDemoStore(null);
  await store.apply({
    job_id: "job-1",
    full_name: "Test Person",
    email: "test@example.com",
    phone: "",
    skills: ["React", "TypeScript", "CSS", "Testing"],
    screening_answers: {},
    resume: null,
  });
  const { user } = open("/settings", store);
  await user.click(await screen.findByRole("switch", { name: /Notify hiring manager/ }));
  await user.click(await screen.findByRole("button", { name: "Notifications, new" }));
  await user.click(await screen.findByRole("button", { name: /Test Person.*top match/ }));
  within(await screen.findByRole("dialog")).getByRole("heading", { name: "Test Person" });
  await user.keyboard("{Escape}");
  await screen.findByRole("button", { name: "Notifications" });
});

it("answers every item of the account menu", async () => {
  const { user } = open("/");
  for (const [item, answer] of [
    ["Team members", /one recruiter/],
    ["Billing", /nothing to bill/],
    ["Sign out", /without an account/],
  ] as const) {
    await user.click(await screen.findByRole("button", { name: "Account: Riley Hayes" }));
    await user.click(await screen.findByRole("menuitem", { name: item }));
    await screen.findByText(answer);
  }
  await user.click(await screen.findByRole("button", { name: "Account: Riley Hayes" }));
  await user.click(await screen.findByRole("menuitem", { name: "Profile" }));
  await screen.findByRole("heading", { name: "Settings" });
});

it("takes an application from the careers page to the pipeline", async () => {
  const { store, user } = open("/careers");
  await user.click(await screen.findByRole("link", { name: /Data Analyst/ }));
  await user.type(await screen.findByLabelText("Full name"), "Test Person");
  await user.type(screen.getByLabelText("Email"), "test@example.com");
  await user.click(screen.getByRole("button", { name: "SQL" }));
  await user.click(screen.getByRole("button", { name: "Python" }));
  await user.type(screen.getByLabelText(/Tell us about an analysis/), "A pricing test.");
  await user.click(screen.getByRole("button", { name: "Submit application" }));
  await screen.findByText("Application received!");
  const [newest] = await store.listCandidates();
  expect(newest).toMatchObject({
    full_name: "Test Person",
    match_score: 50,
    stage: "applied",
    tags: ["New"],
  });
});

it("refuses an application made of spaces and a file that is not a PDF", async () => {
  const { store, user } = open("/careers/job-1");
  const before = (await store.listCandidates()).length;
  await user.type(await screen.findByLabelText("Full name"), "   ");
  await user.type(screen.getByLabelText("Email"), "test@example.com");
  await user.type(screen.getByLabelText("Skills"), " , ");
  for (const box of document.querySelectorAll("textarea")) await user.type(box, "  ");
  const submit = screen.getByRole("button", { name: "Submit application" });
  const alert = () => screen.getByRole("alert").textContent;
  await user.click(submit);
  expect(alert()).toBe("Enter your name.");
  await user.type(screen.getByLabelText("Full name"), "Test Person");
  await user.click(submit);
  expect(alert()).toBe("List at least one skill.");
  await user.type(screen.getByLabelText("Skills"), "React");
  await user.click(submit);
  expect(alert()).toBe("Answer every question.");
  const picture = new File(["x"], "photo.png", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Resume (PDF)"), { target: { files: [picture] } });
  expect(alert()).toBe("Choose a PDF file.");
  expect((await store.listCandidates()).length).toBe(before);
});

it("does not open the public page of a draft", async () => {
  open("/careers/job-5");
  await screen.findByRole("heading", { name: "Role not found" });
});

it("advances and rejects a candidate from the drawer and records it", async () => {
  const store = createDemoStore(null);
  const candidate = (await store.listCandidates()).find((c) => c.stage === "screening")!;
  const { user } = open(`/candidates?candidate=${candidate.id}`, store);
  const panel = within(await screen.findByRole("dialog"));
  await user.click(panel.getByRole("button", { name: "Advance" }));
  await panel.findByText("Interview");
  await user.click(panel.getByRole("button", { name: "Reject" }));
  await panel.findByText("Rejected");
  expect((panel.getByRole("button", { name: "Advance" }) as HTMLButtonElement).disabled).toBe(true);
  await user.click(panel.getByRole("tab", { name: "Activity" }));
  await panel.findByText("stage change → interview");
  await panel.findByText("stage change → rejected");
});

it("puts a card back when the backend refuses the move", async () => {
  const store = createDemoStore(null);
  const candidate = (await store.listCandidates()).find((c) => c.stage === "screening")!;
  store.moveCandidate = () => Promise.reject(new Error("No permission"));
  const { user } = open(`/candidates?candidate=${candidate.id}`, store);
  const panel = within(await screen.findByRole("dialog"));
  await user.click(panel.getByRole("button", { name: "Reject" }));
  await screen.findByText("No permission");
  await panel.findByText("Screening");
});

it("saves feedback with its ratings", async () => {
  const store = createDemoStore(null);
  const candidate = (await store.listCandidates()).find((c) => c.stage === "screening")!;
  const before = (await store.listReviews(candidate.id)).length;
  const { user } = open(`/candidates?candidate=${candidate.id}`, store);
  const panel = within(await screen.findByRole("dialog"));
  await user.click(panel.getByRole("tab", { name: "Notes & Scorecard" }));
  await user.click(panel.getByRole("button", { name: "Technical: 5 of 5" }));
  await user.type(panel.getByLabelText("Private internal comments"), "Clear answers.");
  await user.click(panel.getByRole("button", { name: "Save feedback" }));
  await panel.findByText("Clear answers.");
  const reviews = await store.listReviews(candidate.id);
  expect(reviews).toHaveLength(before + 1);
  expect(reviews[0]).toMatchObject({
    reviewer_name: "Riley Hayes",
    rating_technical: 5,
    rating_communication: 4,
    rating_culture: 4,
  });
});

it("moves a candidate by dragging a card", async () => {
  const { store } = open("/candidates");
  const from = await screen.findByRole("region", { name: "Applied" });
  const card = (await within(from).findAllByRole("button"))[0];
  const name = card.querySelector(".truncate.text-sm.font-semibold")!.textContent;
  const transfer = { value: "" };
  const dataTransfer = {
    setData: (_type: string, value: string) => (transfer.value = value),
    getData: () => transfer.value,
  };
  fireEvent.dragStart(card, { dataTransfer });
  fireEvent.drop(screen.getByRole("region", { name: "Offer" }), { dataTransfer });
  await waitFor(() =>
    expect(within(screen.getByRole("region", { name: "Offer" })).getByText(name!)).toBeTruthy(),
  );
  const moved = (await store.listCandidates()).find((c) => c.full_name === name);
  expect(moved?.stage).toBe("offer");
});

it("returns the keyboard focus to the card when the panel closes", async () => {
  const { user } = open("/candidates");
  const column = within(await screen.findByRole("region", { name: "Applied" }));
  const card = (await column.findAllByRole("button"))[0];
  await user.click(card);
  await screen.findByRole("dialog");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement?.id).toBe(card.id));
});

it("posts a job in three steps", async () => {
  const { store, user } = open("/analytics");
  await user.click(await screen.findByRole("button", { name: "Post New Job" }));
  const form = within(await screen.findByRole("dialog"));
  const next = form.getByRole("button", { name: "Continue" }) as HTMLButtonElement;
  expect(next.disabled).toBe(true);
  await user.type(form.getByLabelText("Job title"), "QA Engineer");
  await user.type(form.getByLabelText("Salary min ($)"), "90000");
  await user.type(form.getByLabelText("Salary max ($)"), "50000");
  await user.click(next);
  await screen.findByText("The highest salary is below the lowest.");
  await user.clear(form.getByLabelText("Salary max ($)"));
  await user.click(next);
  await user.type(form.getByLabelText("Job description"), "Own the test plan.");
  await user.type(form.getByLabelText("Requirements"), "Testing, Python");
  await user.click(form.getByRole("button", { name: "Continue" }));
  for (const [i, question] of ["Same?", "Same?"].entries()) {
    await user.click(form.getByRole("button", { name: "Add question" }));
    await user.type(form.getByLabelText(`Question ${i + 2}`), question);
  }
  await user.click(form.getByRole("button", { name: "Publish job" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect((await store.listJobs())[0]).toMatchObject({
    title: "QA Engineer",
    department: "Engineering",
    status: "active",
    required_skills: ["Testing", "Python"],
    salary_min: 90000,
    salary_max: null,
    screening_questions: ["Why are you interested in this role?", "Same?"],
  });
});

it("filters jobs, switches to the table and changes a status", async () => {
  const { store, user } = open("/jobs");
  await user.type(await screen.findByLabelText("Search job title"), "devops");
  await user.click(screen.getByRole("button", { name: "Table view" }));
  await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(2));
  await user.click(screen.getByRole("button", { name: "Status of DevOps Engineer: draft" }));
  await user.click(await screen.findByRole("menuitemradio", { name: "Active" }));
  await screen.findByRole("button", { name: "Status of DevOps Engineer: active" });
  expect((await store.listJobs()).find((j) => j.id === "job-5")!.status).toBe("active");
});

it("applies the settings", async () => {
  const { router, user } = open("/settings");
  const name = await screen.findByLabelText("Company name");
  await user.clear(name);
  await user.type(name, "Northwind Ltd");
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  await user.click(screen.getByRole("switch", { name: "Match score against job" }));
  await user.click(screen.getByRole("switch", { name: "Suggest skills to applicants" }));
  await router.navigate({ to: "/candidates" });
  await screen.findByRole("region", { name: "Applied" });
  expect(screen.queryByText(/% match/)).toBeNull();
  await router.navigate({ to: "/careers/$jobId", params: { jobId: "job-1" } });
  await screen.findByRole("link", { name: "Northwind Careers" });
  expect(screen.queryByRole("button", { name: "React" })).toBeNull();
});

it("resets the demo data", async () => {
  const store = createDemoStore(null);
  await store.setJobStatus("job-1", "closed");
  const { user } = open("/settings", store);
  await user.click(await screen.findByRole("button", { name: "Reset demo data" }));
  await waitFor(async () =>
    expect((await store.listJobs()).find((j) => j.id === "job-1")!.status).toBe("active"),
  );
});

it("asks for sign-in when a real backend is connected", async () => {
  const signIn = vi.fn(() => Promise.reject(new Error("Wrong password")));
  const listCandidates = vi.fn();
  const { user } = open("/", {
    ...createDemoStore(null),
    mode: "supabase",
    listCandidates,
    auth: {
      onChange: (listener) => {
        listener(null);
        return () => {};
      },
      signIn,
      signOut: async () => {},
    },
  });
  await user.type(await screen.findByLabelText("Email"), "a@example.com");
  await user.type(screen.getByLabelText("Password"), "test-value");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect((await screen.findByRole("alert")).textContent).toBe("Wrong password");
  expect(listCandidates).not.toHaveBeenCalled();
});

it("marks the recruiter and public pages as demo data", async () => {
  const { router } = open("/");
  await screen.findByText(/Demo data\./);
  await router.navigate({ to: "/careers" });
  await screen.findByRole("heading", { name: "Open roles" });
  screen.getByText(/Demo data\./);
});

it("shows a page for unknown addresses", async () => {
  open("/nowhere");
  await screen.findByText("Page not found");
});
