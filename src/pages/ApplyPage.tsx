import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import {
  Briefcase,
  Check,
  CheckCircle2,
  DollarSign,
  Loader2,
  MapPin,
  Plus,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CareersLayout } from "@/components/CareersLayout";
import { Field } from "@/components/Field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useJobs } from "@/data/queries";
import { useStore } from "@/data/store";
import { salaryRange } from "@/lib/format";
import { compareSkills, parseSkills } from "@/lib/match";
import { useSettings } from "@/lib/settings";
import type { Job } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export function ApplyPage() {
  const { jobId } = useParams({ from: "/careers/$jobId" });
  const jobs = useJobs();
  const job = jobs.data?.find((j) => j.id === jobId && j.status === "active");

  if (jobs.isPending)
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Loading" />
      </div>
    );

  if (!job)
    return (
      <div className="grid min-h-screen place-items-center px-4 text-center">
        <div>
          <h1 className="text-xl font-semibold">Role not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {jobs.error
              ? `The roles could not be loaded: ${jobs.error.message}`
              : "This role may have been closed or the link is incorrect."}
          </p>
          <Link to="/careers" className="mt-4 inline-block text-sm text-primary hover:underline">
            See all open roles
          </Link>
        </div>
      </div>
    );

  const salary = salaryRange(job);
  return (
    <CareersLayout title={job.title} back>
      <div className="mb-8">
        <Badge variant="secondary" className="rounded-md">
          {job.department}
        </Badge>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{job.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4" /> {job.location}
          </span>
          <span className="flex items-center gap-1">
            <Briefcase className="h-4 w-4" /> {job.type.replace("_", " ")}
          </span>
          {salary && (
            <span className="flex items-center gap-1">
              <DollarSign className="h-4 w-4" />
              {salary}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card className="rounded-2xl">
          <CardContent className="p-6 leading-relaxed">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              About the role
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm">
              {job.description || "No description provided."}
            </p>
            <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Requirements
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm">
              {job.required_skills.length ? job.required_skills.join(", ") : "See job description."}
            </p>
          </CardContent>
        </Card>

        <Card className="h-fit rounded-2xl border-primary/20 shadow-[var(--shadow-elegant)] lg:sticky lg:top-6">
          <CardContent className="p-6">
            <ApplyForm key={job.id} job={job} />
          </CardContent>
        </Card>
      </div>
    </CareersLayout>
  );
}

function ApplyForm({ job }: { job: Job }) {
  const store = useStore();
  const client = useQueryClient();
  const { suggestSkills } = useSettings();
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", skills: "" });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [resume, setResume] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const set = (values: Partial<typeof form>) => setForm((f) => ({ ...f, ...values }));

  const apply = useMutation({
    mutationFn: () =>
      store.apply({
        job_id: job.id,
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        skills: parseSkills(form.skills),
        screening_answers: answers,
        resume,
      }),
    onSuccess: () => {
      toast.success("Application submitted");
      void client.invalidateQueries({ queryKey: ["candidates"] });
    },
    onError: (error) => toast.error(error.message),
  });

  if (apply.isSuccess) {
    return (
      <div role="status" className="py-6 text-center">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold">Application received!</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {store.mode === "demo"
            ? "It is now in the pipeline. This is a demo, so nobody will contact you."
            : "The hiring team can now see it. We'll be in touch soon."}
        </p>
      </div>
    );
  }

  const listed = parseSkills(form.skills);
  const { matched } = compareSkills(job.required_skills, listed);

  const toggleSkill = (skill: string) =>
    set({
      skills: (matched.includes(skill)
        ? listed.filter((s) => s.toLowerCase() !== skill.toLowerCase())
        : [...listed, skill]
      ).join(", "),
    });

  const chooseFile = (file: File | null) => {
    const refused = !file
      ? null
      : file.type !== "application/pdf"
        ? "Choose a PDF file."
        : file.size > MAX_RESUME_BYTES
          ? "The file is larger than 5 MB."
          : null;
    setProblem(refused);
    setResume(refused ? null : file);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // The browser's own "required" check accepts spaces.
        const blank = !form.full_name.trim()
          ? "Enter your name."
          : listed.length === 0
            ? "List at least one skill."
            : job.screening_questions.some((question) => !answers[question]?.trim())
              ? "Answer every question."
              : null;
        setProblem(blank);
        if (!blank) apply.mutate();
      }}
      className="space-y-3"
    >
      <h3 className="text-base font-semibold">Apply for this role</h3>
      <Field label="Full name" className="gap-1.5">
        {(id) => (
          <Input
            id={id}
            required
            autoComplete="name"
            value={form.full_name}
            onChange={(e) => set({ full_name: e.target.value })}
          />
        )}
      </Field>
      <Field label="Email" className="gap-1.5">
        {(id) => (
          <Input
            id={id}
            required
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => set({ email: e.target.value })}
          />
        )}
      </Field>
      <Field label="Phone" className="gap-1.5">
        {(id) => (
          <Input
            id={id}
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
        )}
      </Field>
      <Field label="Skills" className="gap-1.5">
        {(id) => (
          <Input
            id={id}
            required
            placeholder="Separate with commas"
            value={form.skills}
            onChange={(e) => set({ skills: e.target.value })}
          />
        )}
      </Field>
      {suggestSkills && job.required_skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {job.required_skills.map((skill) => {
            const on = matched.includes(skill);
            const Icon = on ? Check : Plus;
            return (
              <button
                key={skill}
                type="button"
                aria-pressed={on}
                className={cn(
                  "flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs font-medium transition-colors hover:bg-secondary",
                  on && "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15",
                )}
                onClick={() => toggleSkill(skill)}
              >
                <Icon className="h-3 w-3" /> {skill}
              </button>
            );
          })}
        </div>
      )}
      <Field label="Resume (PDF)" className="gap-1.5">
        {(id) => (
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 px-4 py-6 text-sm text-muted-foreground transition focus-within:ring-1 focus-within:ring-ring hover:bg-muted">
            <Upload className="h-4 w-4 shrink-0" />
            <span className="min-w-0 truncate">{resume ? resume.name : "Click to upload"}</span>
            <input
              id={id}
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(e) => chooseFile(e.target.files?.[0] ?? null)}
            />
          </label>
        )}
      </Field>
      {job.screening_questions.map((question) => (
        <Field key={question} label={question} className="gap-1.5">
          {(id) => (
            <Textarea
              id={id}
              required
              rows={2}
              value={answers[question] ?? ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [question]: e.target.value }))}
            />
          )}
        </Field>
      ))}
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      <Button type="submit" className="w-full rounded-lg" disabled={apply.isPending}>
        {apply.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Submit application
      </Button>
      <p className="text-center text-[11px] text-muted-foreground">
        Your skills are compared with the requirements of this role.
      </p>
    </form>
  );
}
