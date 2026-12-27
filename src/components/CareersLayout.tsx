import { Link } from "@tanstack/react-router";
import { ArrowLeft, Sparkles } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { DemoNote } from "@/components/DemoNote";
import { careersName, useSettings } from "@/lib/settings";

type Props = { title: string; back?: boolean; children: ReactNode };

export function CareersLayout({ title, back = false, children }: Props) {
  const name = careersName(useSettings().company);
  useEffect(() => {
    document.title = `${title} · ${name}`;
  }, [title, name]);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background to-muted/40">
      <header className="border-b border-border bg-background/70 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <Link to="/careers" className="flex items-center gap-2 text-sm font-semibold">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            {name}
          </Link>
          <Link
            to={back ? "/careers" : "/"}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3 w-3" /> {back ? "All roles" : "Dashboard"}
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">{children}</main>
      <DemoNote />
    </div>
  );
}
