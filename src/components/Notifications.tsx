import { useNavigate } from "@tanstack/react-router";
import { Bell, Sparkles, UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCandidates, useJobs } from "@/data/queries";
import { isRecent } from "@/lib/format";
import { saveSettings, useSettings } from "@/lib/settings";

const DAYS = 7;
const MAX_SHOWN = 6;
const TOP_MATCH = 90;

/** Applications from the last week. The dot stays until the list has been opened. */
export function Notifications() {
  const jobs = useJobs();
  const candidates = useCandidates();
  const navigate = useNavigate();
  const { notifyTopMatch, seenUntil } = useSettings();
  const [open, setOpen] = useState(false);

  const recent = (candidates.data ?? []).filter((c) => isRecent(c, DAYS));
  const unseen = recent.some((c) => c.created_at > seenUntil);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next && recent[0]) saveSettings({ seenUntil: recent[0].created_at });
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative rounded-lg"
          aria-label={unseen ? "Notifications, new" : "Notifications"}
        >
          <Bell className="h-4 w-4" />
          {unseen && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-1">
        <p className="px-2 py-1.5 text-sm font-semibold">Applications this week</p>
        {recent.length === 0 && (
          <p className="p-3 text-center text-xs text-muted-foreground">
            No applications in the last seven days.
          </p>
        )}
        {recent.slice(0, MAX_SHOWN).map((c) => {
          const top = notifyTopMatch && (c.match_score ?? 0) > TOP_MATCH;
          const Icon = top ? Sparkles : UserPlus;
          return (
            <button
              key={c.id}
              type="button"
              className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              onClick={() => {
                setOpen(false);
                void navigate({ to: "/candidates", search: { candidate: c.id } });
              }}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${top ? "text-primary" : "text-muted-foreground"}`}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {c.full_name}
                  {top && <span className="text-primary"> · top match</span>}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {jobs.data?.find((j) => j.id === c.job_id)?.title} ·{" "}
                  {new Date(c.created_at).toLocaleDateString()}
                </span>
              </span>
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
