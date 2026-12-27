import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

export function ScoreBadge({ score }: { score: number | null }) {
  const { showScores } = useSettings();
  if (score === null || !showScores) return null;
  const tone =
    score >= 90
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : score >= 75
        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
        : score >= 60
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : "bg-rose-50 text-rose-700 border-rose-200";
  return (
    <Badge className={cn("gap-1 rounded-md border font-medium", tone)}>
      <Sparkles className="h-3 w-3" /> {score}% match
    </Badge>
  );
}
