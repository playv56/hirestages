import { Link } from "@tanstack/react-router";
import { ArrowRight, MapPin } from "lucide-react";
import { CareersLayout } from "@/components/CareersLayout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useJobs } from "@/data/queries";
import { salaryRange } from "@/lib/format";
import { JOB_TYPES } from "@/lib/types";

export function CareersPage() {
  const jobs = useJobs();
  const open = jobs.data?.filter((job) => job.status === "active") ?? [];
  return (
    <CareersLayout title="Open roles">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Open roles</h1>
      {jobs.error && (
        <p role="alert" className="mt-6 text-sm text-destructive">
          The roles could not be loaded: {jobs.error.message}
        </p>
      )}
      {jobs.data && open.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">There are no open roles right now.</p>
      )}
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {open.map((job) => (
          <li key={job.id}>
            <Link to="/careers/$jobId" params={{ jobId: job.id }}>
              <Card className="rounded-2xl border-border/70 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:shadow-md">
                <CardContent className="p-5">
                  <div className="truncate text-base font-semibold tracking-tight">{job.title}</div>
                  <div className="truncate text-xs text-muted-foreground">{job.department}</div>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {job.location}
                    </span>
                    <Badge variant="secondary" className="rounded-md">
                      {JOB_TYPES[job.type]}
                    </Badge>
                    {salaryRange(job) && <span>{salaryRange(job)}</span>}
                    <ArrowRight className="ml-auto h-4 w-4 text-primary" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </CareersLayout>
  );
}
