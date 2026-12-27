import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  Phone,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ScoreBadge } from "@/components/ScoreBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DEMO_RECRUITER } from "@/data/demo-data";
import { useMoveCandidate } from "@/data/queries";
import { useStore } from "@/data/store";
import { useSettings } from "@/lib/settings";
import { summarize } from "@/lib/summary";
import { nextStage, stageInfo, type Candidate, type Job } from "@/lib/types";

type StarsProps = { label: string; value: number; onChange: (value: number) => void };

function Stars({ label, value, onChange }: StarsProps) {
  return (
    <div className="flex gap-0.5" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${label}: ${n} of 5`}
          aria-pressed={n === value}
          onClick={() => onChange(n)}
          className="rounded p-0.5 transition-transform hover:scale-110"
        >
          <Star
            className={`h-4 w-4 ${n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`}
          />
        </button>
      ))}
    </div>
  );
}

type Props = { candidate: Candidate | undefined; job: Job | undefined; onClose: () => void };

export function CandidateDrawer({ candidate, job, onClose }: Props) {
  const closed = useRef<string>(undefined);
  return (
    <Sheet
      open={candidate !== undefined}
      onOpenChange={(open) => {
        if (open) return;
        closed.current = candidate?.id;
        onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full overflow-hidden p-0 sm:max-w-5xl"
        onCloseAutoFocus={() => document.getElementById(`candidate-${closed.current}`)?.focus()}
      >
        {candidate && <Details key={candidate.id} candidate={candidate} job={job} />}
      </SheetContent>
    </Sheet>
  );
}

function Details({ candidate, job }: { candidate: Candidate; job: Job | undefined }) {
  const store = useStore();
  const client = useQueryClient();
  const move = useMoveCandidate();
  const { showScores } = useSettings();
  const [tech, setTech] = useState(4);
  const [comm, setComm] = useState(4);
  const [culture, setCulture] = useState(4);
  const [reviewer, setReviewer] = useState(store.mode === "demo" ? DEMO_RECRUITER : "");
  const [feedback, setFeedback] = useState("");

  const reviews = useQuery({
    queryKey: ["reviews", candidate.id],
    queryFn: () => store.listReviews(candidate.id),
  });
  const activity = useQuery({
    queryKey: ["activity", candidate.id],
    queryFn: () => store.listActivity(candidate.id),
  });
  const resume = useQuery({
    queryKey: ["resume", candidate.id],
    queryFn: () => store.resumeUrl(candidate),
    enabled: candidate.resume_path !== null,
    staleTime: 0,
    gcTime: 0,
  });
  const resumeUrl = resume.data ?? null;
  useEffect(
    () => () => {
      if (resumeUrl?.startsWith("blob:")) URL.revokeObjectURL(resumeUrl);
    },
    [resumeUrl],
  );

  const submitReview = useMutation({
    mutationFn: () =>
      store.addReview({
        candidate_id: candidate.id,
        reviewer_name: reviewer.trim(),
        rating_technical: tech,
        rating_communication: comm,
        rating_culture: culture,
        feedback: feedback.trim(),
      }),
    onSuccess: () => {
      toast.success("Feedback saved");
      setFeedback("");
      void client.invalidateQueries({ queryKey: ["reviews", candidate.id] });
    },
    onError: (error) => toast.error(error.message),
  });

  const stage = stageInfo(candidate.stage);
  const next = nextStage(candidate.stage);
  const { summary, strengths, watchOuts } = summarize(candidate, job);
  const answers = Object.entries(candidate.screening_answers);

  return (
    <div className="flex h-full flex-col">
      <SheetHeader className="border-b border-border p-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <SheetTitle className="truncate text-xl">{candidate.full_name}</SheetTitle>
            <SheetDescription className="mt-1 flex flex-wrap items-center gap-3 text-xs">
              <span className="flex min-w-0 items-center gap-1 wrap-anywhere">
                <Mail className="h-3 w-3 shrink-0" /> {candidate.email}
              </span>
              {candidate.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3 w-3" /> {candidate.phone}
                </span>
              )}
              {resumeUrl && (
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-primary hover:underline lg:hidden"
                >
                  <FileText className="h-3 w-3" /> Resume
                </a>
              )}
            </SheetDescription>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge className={`rounded-md border ${stage.tone}`}>{stage.label}</Badge>
              <ScoreBadge score={candidate.match_score} />
              {candidate.tags.map((t) => (
                <Badge key={t} variant="secondary" className="rounded-md text-xs">
                  {t}
                </Badge>
              ))}
            </div>
          </div>
          <div className="mt-3 flex shrink-0 gap-2 sm:mt-0 sm:pr-6">
            <Button
              size="sm"
              variant="outline"
              className="rounded-lg"
              disabled={!next || move.isPending}
              onClick={() => move.mutate({ id: candidate.id, stage: "rejected" })}
            >
              <ThumbsDown className="mr-1 h-4 w-4" /> Reject
            </Button>
            <Button
              size="sm"
              className="rounded-lg"
              disabled={!next || move.isPending}
              title={next ? `Move to ${stageInfo(next).label}` : undefined}
              onClick={() => next && move.mutate({ id: candidate.id, stage: next })}
            >
              <ThumbsUp className="mr-1 h-4 w-4" /> Advance
            </Button>
          </div>
        </div>
      </SheetHeader>

      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[1fr_1.1fr]">
        {/* Resume pane */}
        <div className="hidden overflow-hidden border-r border-border bg-muted/30 lg:block">
          <div className="flex h-full flex-col">
            <div className="flex items-center gap-2 border-b border-border bg-background/60 px-4 py-2 text-xs text-muted-foreground">
              <FileText className="h-4 w-4" /> Resume preview
            </div>
            {resumeUrl ? (
              <iframe
                src={resumeUrl}
                title="Resume"
                className="h-full w-full flex-1 bg-background"
              />
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
                {candidate.resume_path
                  ? resume.isPending
                    ? "Loading the resume."
                    : "The demo keeps uploaded files only until the page is reloaded."
                  : "No resume uploaded yet. Skill match shown on the right."}
              </div>
            )}
          </div>
        </div>

        {/* Right pane */}
        <div className="min-h-0 overflow-y-auto">
          <Tabs defaultValue="summary" className="w-full">
            <div className="sticky top-0 z-10 border-b border-border bg-background/90 px-6 pt-4 backdrop-blur-sm">
              <TabsList className="grid w-full grid-cols-3 rounded-lg">
                <TabsTrigger value="summary" className="rounded-md">
                  Summary
                </TabsTrigger>
                <TabsTrigger value="notes" className="rounded-md">
                  Notes & Scorecard
                </TabsTrigger>
                <TabsTrigger value="activity" className="rounded-md">
                  Activity
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="summary" className="space-y-5 p-6">
              <section className="rounded-xl border border-border bg-gradient-to-br from-primary/5 via-background to-background p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-primary">
                  <Sparkles className="h-3.5 w-3.5" /> Summary vs. Job Description
                </div>
                <p className="text-sm leading-relaxed text-foreground">{summary}</p>
              </section>

              <section>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Top skills
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {candidate.skills.map((s) => (
                    <Badge key={s} variant="outline" className="rounded-md">
                      {s}
                    </Badge>
                  ))}
                </div>
              </section>

              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-4">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Strengths
                  </h4>
                  <ul className="space-y-1.5 text-sm">
                    {strengths.map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                    {strengths.length === 0 && (
                      <li className="text-muted-foreground">No required skill is listed.</li>
                    )}
                  </ul>
                </div>
                <div className="rounded-xl border border-border bg-card p-4">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-700">
                    Watch-outs
                  </h4>
                  <ul className="space-y-1.5 text-sm">
                    {watchOuts.map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                    {watchOuts.length === 0 && (
                      <li className="text-muted-foreground">Nothing to flag.</li>
                    )}
                  </ul>
                </div>
              </section>

              {answers.length > 0 && (
                <section>
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Screening answers
                  </h4>
                  <dl className="space-y-3 rounded-xl border border-border bg-card p-4 text-sm">
                    {answers.map(([question, answer]) => (
                      <div key={question}>
                        <dt className="text-muted-foreground">{question}</dt>
                        <dd className="whitespace-pre-wrap">{answer}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              <section>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Application
                </h4>
                <dl className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Name</dt>
                    <dd>{candidate.full_name}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Email</dt>
                    <dd>{candidate.email}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Phone</dt>
                    <dd>{candidate.phone ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Match score</dt>
                    <dd>
                      {showScores && candidate.match_score !== null
                        ? `${candidate.match_score}%`
                        : "—"}
                    </dd>
                  </div>
                </dl>
              </section>
            </TabsContent>

            <TabsContent value="notes" className="space-y-5 p-6">
              <div className="rounded-xl border border-border bg-card p-4">
                <h4 className="mb-3 text-sm font-semibold">Scorecard</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Technical</span>
                    <Stars label="Technical" value={tech} onChange={setTech} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Communication</span>
                    <Stars label="Communication" value={comm} onChange={setComm} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Culture fit</span>
                    <Stars label="Culture fit" value={culture} onChange={setCulture} />
                  </div>
                </div>
                <div className="mt-4 grid gap-2">
                  <Input
                    value={reviewer}
                    onChange={(e) => setReviewer(e.target.value)}
                    placeholder="Reviewer"
                    aria-label="Reviewer"
                  />
                  <Textarea
                    rows={3}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Private internal comments…"
                    aria-label="Private internal comments"
                  />
                  <Button
                    onClick={() => submitReview.mutate()}
                    disabled={submitReview.isPending || !feedback.trim() || !reviewer.trim()}
                    className="w-fit"
                  >
                    Save feedback
                  </Button>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Team feedback
                </h4>
                <div className="space-y-2">
                  {(reviews.data ?? []).map((e) => (
                    <div key={e.id} className="rounded-xl border border-border bg-card p-3 text-sm">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-medium">{e.reviewer_name}</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(e.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="mb-1 flex gap-3 text-xs text-muted-foreground">
                        <span>Tech {e.rating_technical}/5</span>
                        <span>Comm {e.rating_communication}/5</span>
                        <span>Culture {e.rating_culture}/5</span>
                      </div>
                      <p className="text-foreground">{e.feedback}</p>
                    </div>
                  ))}
                  {(reviews.data ?? []).length === 0 && (
                    <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      No feedback yet. Add the first one above.
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="activity" className="p-6">
              <ol className="relative space-y-4 border-l border-border pl-4">
                <li className="relative">
                  <span className="absolute -left-[21px] top-1 grid h-4 w-4 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                  </span>
                  <div className="text-sm">Application received</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(candidate.created_at).toLocaleString()}
                  </div>
                </li>
                {(activity.data ?? []).map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[21px] top-1 grid h-4 w-4 place-items-center rounded-full bg-primary/10 text-primary">
                      <Clock className="h-3 w-3" />
                    </span>
                    <div className="text-sm">stage change → {a.to_stage}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(a.created_at).toLocaleString()} · {a.actor}
                    </div>
                  </li>
                ))}
              </ol>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
