import { useId, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = { label: string; className?: string; children: (id: string) => ReactNode };

/** Links a label to the control it describes. */
export function Field({ label, className, children }: Props) {
  const id = useId();
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  );
}
