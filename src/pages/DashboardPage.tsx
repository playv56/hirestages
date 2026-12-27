import { Link } from "@tanstack/react-router";
import { ArrowRight, Briefcase, Clock, TrendingUp, Users } from "lucide-react";
import type { ComponentType } from "react";
import { JobStatusBadge } from "@/components/JobStatusBadge";
import { ScoreBadge } from "@/components/ScoreBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DEMO_RECRUITER } from "@/data/demo-data";
import { useCandidates, useHires, useJobs } from "@/data/queries";
import { useStore } from "@/data/store";
import { addedInLastDays, startOfMonth, startOfQuarter } from "@/lib/format";
import { isOpen, STAGES } from "@/lib/types";

function Stat({
  label,
  value,
  trend,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  trend: string;
  icon: ComponentType<{ className?: string }>;
  tone: string;
}) {
  return (
    <Card className="rounded-2xl border-border/70 shadow-[var(--shadow-card)]">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </div>
            <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
            <div className="mt-1 flex items-center gap-1 text-xs text-emerald-600">
              <TrendingUp className="h-3 w-3" />
              {trend}
            </div>
          </div>
          <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const jobs = useJobs();
  const candidates = useCandidates();
  const hires = useHires();
  const { mode } = useStore();

  const activeJobs = (jobs.data ?? []).filter((j) => j.status === "active");
  const total = candidates.data?.length ?? 0;
  const open = (candidates.data ?? []).filter(isOpen);
  const inPipeline = open.length;
  const hired = (candidates.data ?? []).filter((c) => c.stage === "hired");
  /** People who are still hired and got there after the given time. */
  const hiredSince = (time: number) =>
    hired.filter((c) =>
      hires.data?.some((h) => h.candidate_id === c.id && Date.parse(h.created_at) >= time),
    ).length;

  return (
    <>
      <div className="mb-6 rounded-2xl border border-border/60 bg-(image:--gradient-primary) p-6 text-primary-foreground shadow-[var(--shadow-elegant)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div className="min-w-0">
            <div className="text-xs font-medium uppercase tracking-widest opacity-80">
              Welcome back{mode === "demo" && `, ${DEMO_RECRUITER.split(" ")[0]}`}
            </div>
            <h2 className="mt-1 truncate text-2xl font-semibold tracking-tight">
              {inPipeline} candidates in your pipeline
            </h2>
            <p className="mt-1 text-sm opacity-80">
              {activeJobs.length} active roles · {hiredSince(startOfQuarter())} hired this quarter
            </p>
          </div>
          <Link
            to="/candidates"
            className="hidden items-center gap-1 rounded-lg bg-white/15 px-3 py-2 text-sm font-medium backdrop-blur transition hover:bg-white/25 sm:inline-flex"
          >
            Open pipeline <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Active jobs"
          value={String(activeJobs.length)}
          trend={`+${addedInLastDays(activeJobs, 7)} vs last week`}
          icon={Briefcase}
          tone="bg-indigo-100 text-indigo-700"
        />
        <Stat
          label="Candidates"
          value={String(total)}
          trend={`+${addedInLastDays(candidates.data ?? [], 7)} this week`}
          icon={Users}
          tone="bg-violet-100 text-violet-700"
        />
        <Stat
          label="In pipeline"
          value={String(inPipeline)}
          trend={`+${addedInLastDays(open, 7)} this week`}
          icon={Clock}
          tone="bg-amber-100 text-amber-700"
        />
        <Stat
          label="Hired"
          value={String(hired.length)}
          trend={`+${hiredSince(startOfMonth())} this month`}
          icon={TrendingUp}
          tone="bg-emerald-100 text-emerald-700"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="rounded-2xl lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Pipeline snapshot</CardTitle>
            <Link to="/candidates" className="text-xs font-medium text-primary hover:underline">
              View board
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {STAGES.map((s) => {
                const count = (candidates.data ?? []).filter((c) => c.stage === s.key).length;
                return (
                  <div key={s.key} className={`rounded-xl border p-3 ${s.tone}`}>
                    <div className="text-[10px] font-medium uppercase tracking-wide opacity-80">
                      {s.label}
                    </div>
                    <div className="mt-1 text-2xl font-semibold">{count}</div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base">Top candidates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[...(candidates.data ?? [])]
              .filter((c) => c.stage !== "rejected")
              .sort((a, b) => (b.match_score ?? 0) - (a.match_score ?? 0))
              .slice(0, 5)
              .map((c) => (
                <Link
                  key={c.id}
                  to="/candidates"
                  search={{ candidate: c.id }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border/60 p-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{c.full_name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {jobs.data?.find((j) => j.id === c.job_id)?.title ?? "—"}
                    </div>
                  </div>
                  <ScoreBadge score={c.match_score} />
                </Link>
              ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recently posted jobs</CardTitle>
            <Link to="/jobs" className="text-xs font-medium text-primary hover:underline">
              Manage jobs
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(jobs.data ?? []).slice(0, 4).map((j) => {
                const applicants = (candidates.data ?? []).filter((c) => c.job_id === j.id).length;
                return (
                  <div
                    key={j.id}
                    className="rounded-xl border border-border/60 bg-card p-4 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{j.title}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {j.department} · {j.location}
                        </div>
                      </div>
                      <JobStatusBadge status={j.status} />
                    </div>
                    <div className="mt-3 text-xs text-muted-foreground">
                      {applicants} applicants
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
