import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { ExternalLink, LayoutGrid, List, MapPin, Plus, Search, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { JobDialog } from "@/components/JobDialog";
import { JobStatusMenu } from "@/components/JobStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCandidates, useJobs } from "@/data/queries";
import { salaryRange } from "@/lib/format";

export function JobsPage() {
  // The search text lives in the address, so the header search can open a filtered list.
  const { q = "" } = useSearch({ from: "/recruiter/jobs" });
  const navigate = useNavigate();
  const setQ = (text: string) =>
    navigate({ to: "/jobs", search: text ? { q: text } : {}, replace: true, resetScroll: false });
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"grid" | "table">("grid");
  const [dept, setDept] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  const jobs = useJobs();
  const candidates = useCandidates();

  const departments = useMemo(
    () => Array.from(new Set((jobs.data ?? []).map((j) => j.department))),
    [jobs.data],
  );

  const filtered = (jobs.data ?? []).filter(
    (j) =>
      (dept === "all" || j.department === dept) &&
      (status === "all" || j.status === status) &&
      (q === "" || j.title.toLowerCase().includes(q.trim().toLowerCase())),
  );

  return (
    <>
      <JobDialog open={open} onOpenChange={setOpen} />

      <Card className="mb-4 rounded-2xl">
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => void setQ(e.target.value)}
              aria-label="Search job title"
              placeholder="Search job title…"
              className="h-9 rounded-lg pl-9"
            />
          </div>
          <Select value={dept} onValueChange={setDept}>
            <SelectTrigger className="h-9 w-44 rounded-lg" aria-label="Department">
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-9 w-36 rounded-lg" aria-label="Status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex overflow-hidden rounded-lg border border-border">
            <button
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => setView("grid")}
              className={`px-2.5 py-1.5 text-xs ${view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              aria-label="Table view"
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
              className={`px-2.5 py-1.5 text-xs ${view === "table" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <Button size="sm" onClick={() => setOpen(true)} className="rounded-lg sm:hidden">
            <Plus className="mr-1 h-4 w-4" /> Post
          </Button>
        </CardContent>
      </Card>

      {jobs.data && filtered.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No jobs match these filters.
        </p>
      )}
      {filtered.length > 0 &&
        (view === "grid" ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((j) => {
              const applicants = (candidates.data ?? []).filter((c) => c.job_id === j.id).length;
              return (
                <Card
                  key={j.id}
                  className="group rounded-2xl border-border/70 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <CardContent className="p-5">
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-base font-semibold tracking-tight">
                          {j.title}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">{j.department}</div>
                      </div>
                      <JobStatusMenu job={j} />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {j.location}
                      </span>
                      <Badge variant="secondary" className="rounded-md">
                        {j.type.replace("_", " ")}
                      </Badge>
                      {salaryRange(j) && <span>{salaryRange(j)}</span>}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Users className="h-3 w-3" /> {applicants} applicants
                      </span>
                      {j.status === "active" ? (
                        <Link
                          to="/careers/$jobId"
                          params={{ jobId: j.id }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          Public page <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <span className="text-xs text-muted-foreground">Not public</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="rounded-2xl">
            <CardContent className="p-0">
              <div className="relative overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">Title</th>
                      <th className="px-4 py-3 text-left font-medium">Department</th>
                      <th className="px-4 py-3 text-left font-medium">Location</th>
                      <th className="px-4 py-3 text-left font-medium">Type</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                      <th className="px-4 py-3 text-left font-medium">Applicants</th>
                      <th>
                        <span className="sr-only">Public page</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((j) => {
                      const applicants = (candidates.data ?? []).filter(
                        (c) => c.job_id === j.id,
                      ).length;
                      return (
                        <tr
                          key={j.id}
                          className="border-b border-border/60 last:border-0 hover:bg-muted/30"
                        >
                          <td className="px-4 py-3 font-medium">{j.title}</td>
                          <td className="px-4 py-3 text-muted-foreground">{j.department}</td>
                          <td className="px-4 py-3 text-muted-foreground">{j.location}</td>
                          <td className="px-4 py-3 capitalize text-muted-foreground">
                            {j.type.replace("_", " ")}
                          </td>
                          <td className="px-4 py-3">
                            <JobStatusMenu job={j} />
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{applicants}</td>
                          <td className="px-4 py-3 text-right">
                            {j.status === "active" ? (
                              <Link
                                to="/careers/$jobId"
                                params={{ jobId: j.id }}
                                className="text-xs font-medium text-primary hover:underline"
                              >
                                View
                              </Link>
                            ) : (
                              <span className="text-xs text-muted-foreground">Not public</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ))}
    </>
  );
}
