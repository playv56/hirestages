import { useNavigate, useSearch } from "@tanstack/react-router";
import { GripVertical, Mail } from "lucide-react";
import { useState } from "react";
import { CandidateDrawer } from "@/components/CandidateDrawer";
import { ScoreBadge } from "@/components/ScoreBadge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useCandidates, useJobs, useMoveCandidate } from "@/data/queries";
import { initials } from "@/lib/format";
import { STAGES, type Stage } from "@/lib/types";

export function CandidatesPage() {
  const candidates = useCandidates();
  const jobs = useJobs();
  const move = useMoveCandidate();
  const [dragOver, setDragOver] = useState<Stage | null>(null);
  // The open candidate lives in the address, so a link can point straight at one.
  const { candidate: selected } = useSearch({ from: "/recruiter/candidates" });
  const navigate = useNavigate();
  const select = (id?: string) =>
    navigate({ to: "/candidates", search: id ? { candidate: id } : {}, resetScroll: false });

  const candidate = candidates.data?.find((c) => c.id === selected);
  const jobOf = (id: string) => jobs.data?.find((j) => j.id === id);

  return (
    <>
      <CandidateDrawer
        candidate={candidate}
        job={candidate && jobOf(candidate.job_id)}
        onClose={() => void select()}
      />

      <div className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-3 overflow-x-auto pb-4">
        {STAGES.map((s) => {
          const items = (candidates.data ?? []).filter((c) => c.stage === s.key);
          return (
            <section
              key={s.key}
              aria-label={s.label}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(s.key);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                setDragOver(null);
                const dropped = candidates.data?.find((c) => c.id === id);
                if (dropped && dropped.stage !== s.key) move.mutate({ id, stage: s.key });
              }}
              className={`flex min-h-[400px] flex-col rounded-2xl border p-2 transition-colors ${
                dragOver === s.key
                  ? "border-primary/50 bg-primary/5"
                  : "border-border/60 bg-muted/30"
              }`}
            >
              <div className="mb-2 flex items-center justify-between px-2 pt-1">
                <div className="flex items-center gap-2">
                  <Badge className={`rounded-md border ${s.tone}`}>{s.label}</Badge>
                </div>
                <span className="text-xs font-medium text-muted-foreground">{items.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {items.map((c) => (
                  <Card
                    key={c.id}
                    id={`candidate-${c.id}`}
                    role="button"
                    tabIndex={0}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}
                    onClick={() => void select(c.id)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" && e.key !== " ") return;
                      e.preventDefault();
                      void select(c.id);
                    }}
                    className="cursor-grab rounded-xl border-border/70 bg-card p-3 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing"
                  >
                    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2">
                      <Avatar className="h-8 w-8 shrink-0 border border-border">
                        <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                          {initials(c.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{c.full_name}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {jobOf(c.job_id)?.title ?? "—"}
                        </div>
                      </div>
                      <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                    </div>
                    <div className="mt-2">
                      <ScoreBadge score={c.match_score} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {c.tags.slice(0, 2).map((t) => (
                        <Badge
                          key={t}
                          variant="secondary"
                          className="rounded-md px-1.5 py-0 text-[10px]"
                        >
                          {t}
                        </Badge>
                      ))}
                      {c.skills.slice(0, 2).map((t) => (
                        <Badge
                          key={t}
                          variant="outline"
                          className="rounded-md px-1.5 py-0 text-[10px]"
                        >
                          {t}
                        </Badge>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      <span className="truncate">{c.email}</span>
                    </div>
                  </Card>
                ))}
                {items.length === 0 && (
                  <div className="rounded-xl border border-dashed border-border/60 p-4 text-center text-[11px] text-muted-foreground">
                    Drop candidates here
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
