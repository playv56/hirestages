import { useNavigate } from "@tanstack/react-router";
import { Briefcase, Search, User } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { useCandidates, useJobs } from "@/data/queries";

const MAX_RESULTS = 5;

export function HeaderSearch() {
  const jobs = useJobs();
  const candidates = useCandidates();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const text = query.trim().toLowerCase();

  const foundJobs = (jobs.data ?? [])
    .filter((j) => `${j.title} ${j.department} ${j.location}`.toLowerCase().includes(text))
    .slice(0, MAX_RESULTS);
  const foundCandidates = (candidates.data ?? [])
    .filter((c) => `${c.full_name} ${c.email} ${c.skills.join(" ")}`.toLowerCase().includes(text))
    .slice(0, MAX_RESULTS);
  const results = [
    ...foundJobs.map((job) => ({
      key: job.id,
      icon: Briefcase,
      title: job.title,
      detail: `${job.department} · ${job.location}`,
      go: () => navigate({ to: "/jobs", search: { q: job.title } }),
    })),
    ...foundCandidates.map((c) => ({
      key: c.id,
      icon: User,
      title: c.full_name,
      detail: jobs.data?.find((j) => j.id === c.job_id)?.title ?? c.email,
      go: () => navigate({ to: "/candidates", search: { candidate: c.id } }),
    })),
  ];

  const choose = (result: (typeof results)[number]) => {
    setOpen(false);
    setQuery("");
    void result.go();
  };

  return (
    <div
      className="relative hidden md:block"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        placeholder="Search jobs, candidates…"
        aria-label="Search jobs and candidates"
        className="h-9 w-72 rounded-lg bg-secondary pl-9 text-sm"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && text && results[0]) choose(results[0]);
        }}
      />
      {open && text && (
        <div className="absolute right-0 top-11 z-40 w-80 rounded-lg border border-border bg-popover p-1 shadow-md">
          {results.length === 0 && (
            <p className="p-3 text-center text-xs text-muted-foreground">Nothing found.</p>
          )}
          {results.map((result) => (
            <button
              key={result.key}
              type="button"
              className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              onClick={() => choose(result)}
            >
              <result.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{result.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {result.detail}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
