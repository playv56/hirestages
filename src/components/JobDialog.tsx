import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/Field";
import { useStore } from "@/data/store";
import { parseSkills } from "@/lib/match";
import { JOB_TYPES, type JobType, type NewJob } from "@/lib/types";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Loader2, Plus, X } from "lucide-react";

const EMPTY = {
  title: "",
  department: "Engineering",
  location: "Remote",
  type: "full_time" as JobType,
  salary_min: "",
  salary_max: "",
  description: "",
  requirements: "",
  status: "active" as "active" | "draft",
};
const FIRST_QUESTION = "Why are you interested in this role?";
const STEPS = ["Basics", "Details", "Screening"];

const optionalNumber = (text: string) => (text === "" ? null : Number(text));

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export function JobDialog({ open, onOpenChange }: Props) {
  const store = useStore();
  const client = useQueryClient();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY);
  const [questions, setQuestions] = useState([FIRST_QUESTION]);

  const create = useMutation({
    mutationFn: (job: NewJob) => store.createJob(job),
    onSuccess: (_result, job) => {
      toast.success(job.status === "active" ? "Job posted" : "Draft saved");
      void client.invalidateQueries({ queryKey: ["jobs"] });
      onOpenChange(false);
      setStep(1);
      setForm(EMPTY);
      setQuestions([FIRST_QUESTION]);
    },
    onError: (error) => toast.error(error.message),
  });

  const min = optionalNumber(form.salary_min);
  const max = optionalNumber(form.salary_max);
  const problem =
    !form.title.trim() || !form.department.trim() || !form.location.trim()
      ? "Enter a title, a department and a location."
      : (min ?? 0) < 0 || (max ?? 0) < 0
        ? "A salary cannot be negative."
        : min !== null && max !== null && max < min
          ? "The highest salary is below the lowest."
          : null;

  const next = () => {
    if (step === 1 && problem) toast.error(problem);
    else setStep((s) => s + 1);
  };

  const publish = () =>
    create.mutate({
      title: form.title.trim(),
      department: form.department.trim(),
      location: form.location.trim(),
      type: form.type,
      description: form.description.trim(),
      required_skills: parseSkills(form.requirements),
      salary_min: min,
      salary_max: max,
      status: form.status,
      // Answers are stored by question, so a repeated question would share one answer.
      screening_questions: [...new Set(questions.map((q) => q.trim()).filter(Boolean))],
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[96svh] max-w-2xl overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>Post a new job</DialogTitle>
          <DialogDescription>
            Step {step} of {STEPS.length} — {STEPS[step - 1]}
          </DialogDescription>
          <div className="mt-2 flex gap-1">
            {STEPS.map((name, i) => (
              <div
                key={name}
                className={`h-1 flex-1 rounded-full ${i < step ? "bg-primary" : "bg-secondary"}`}
              />
            ))}
          </div>
        </DialogHeader>

        {step === 1 && (
          <div className="grid gap-4 py-2">
            <Field label="Job title">
              {(id) => (
                <Input
                  id={id}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Senior Frontend Engineer"
                />
              )}
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Department">
                {(id) => (
                  <Input
                    id={id}
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Location">
                {(id) => (
                  <Input
                    id={id}
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Employment type">
                {(id) => (
                  <Select
                    value={form.type}
                    onValueChange={(v) => setForm({ ...form, type: v as JobType })}
                  >
                    <SelectTrigger id={id}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(JOB_TYPES).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>
              <Field label="Status">
                {(id) => (
                  <Select
                    value={form.status}
                    onValueChange={(v) => setForm({ ...form, status: v as "active" | "draft" })}
                  >
                    <SelectTrigger id={id}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Salary min ($)">
                {(id) => (
                  <Input
                    id={id}
                    type="number"
                    value={form.salary_min}
                    onChange={(e) => setForm({ ...form, salary_min: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Salary max ($)">
                {(id) => (
                  <Input
                    id={id}
                    type="number"
                    value={form.salary_max}
                    onChange={(e) => setForm({ ...form, salary_max: e.target.value })}
                  />
                )}
              </Field>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 py-2">
            <Field label="Job description">
              {(id) => (
                <Textarea
                  id={id}
                  rows={5}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What will this person do?"
                />
              )}
            </Field>
            <Field label="Requirements">
              {(id) => (
                <Textarea
                  id={id}
                  rows={4}
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                  placeholder="Must-have skills, separated by commas"
                />
              )}
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-3 py-2">
            <Label>Custom screening questions</Label>
            {questions.map((q, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  aria-label={`Question ${i + 1}`}
                  value={q}
                  onChange={(e) => {
                    const n = [...questions];
                    n[i] = e.target.value;
                    setQuestions(n);
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove question ${i + 1}`}
                  onClick={() => setQuestions(questions.filter((_, j) => j !== i))}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setQuestions([...questions, ""])}
              className="w-fit"
            >
              <Plus className="mr-1 h-4 w-4" /> Add question
            </Button>
          </div>
        )}

        <DialogFooter className="flex justify-between gap-2 sm:justify-between">
          <Button
            variant="ghost"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            <ArrowLeft className="mr-1 h-4 w-4" /> Back
          </Button>
          {step < STEPS.length ? (
            <Button onClick={next} disabled={step === 1 && !form.title.trim()}>
              Continue <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={publish} disabled={create.isPending}>
              {create.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              Publish job
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
