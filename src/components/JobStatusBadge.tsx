import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSetJobStatus } from "@/data/queries";
import type { Job, JobStatus } from "@/lib/types";

const TONES: Record<JobStatus, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  draft: "border-amber-200 bg-amber-50 text-amber-700",
  closed: "border-rose-200 bg-rose-50 text-rose-700",
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return (
    <Badge variant="outline" className={TONES[status]}>
      {status}
    </Badge>
  );
}

/** The same badge, but clicking it publishes, closes or reopens the job. */
export function JobStatusMenu({ job }: { job: Job }) {
  const setStatus = useSetJobStatus();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Status of ${job.title}: ${job.status}`}
          className="flex shrink-0 cursor-pointer rounded-md"
        >
          <JobStatusBadge status={job.status} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Job status</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={job.status}
          onValueChange={(status) => setStatus.mutate({ id: job.id, status: status as JobStatus })}
        >
          <DropdownMenuRadioItem value="active">Active</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="draft">Draft</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="closed">Closed</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
