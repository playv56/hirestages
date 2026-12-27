import { useStore } from "@/data/store";

export function DemoNote() {
  const { mode } = useStore();
  return (
    <footer className="px-4 pb-4 text-center text-[11px] text-muted-foreground sm:px-6 lg:px-8">
      © 2026 Faisal Qanaq.{mode === "demo" && " Demo data."}
    </footer>
  );
}
