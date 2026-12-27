import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Briefcase,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DemoNote } from "@/components/DemoNote";
import { HeaderSearch } from "@/components/HeaderSearch";
import { JobDialog } from "@/components/JobDialog";
import { Notifications } from "@/components/Notifications";
import { SignIn } from "@/components/SignIn";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DEMO_RECRUITER } from "@/data/demo-data";
import { useCandidates, useJobs } from "@/data/queries";
import { useStore } from "@/data/store";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Dashboard", title: "Dashboard", icon: LayoutDashboard },
  { to: "/jobs", label: "Jobs", title: "Jobs", icon: Briefcase },
  { to: "/candidates", label: "Candidates", title: "Candidate Pipeline", icon: Users },
  { to: "/analytics", label: "Analytics", title: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings", title: "Settings", icon: Settings },
] as const;

export function AppShell() {
  const { auth } = useStore();
  // undefined: still checking. null: signed out.
  const [email, setEmail] = useState<string | null | undefined>(auth ? undefined : null);

  useEffect(() => auth?.onChange(setEmail), [auth]);

  if (auth && email === undefined) return null;
  if (auth && email === null) return <SignIn signIn={auth.signIn} />;
  return <Dashboard user={email ?? null} />;
}

function Dashboard({ user }: { user: string | null }) {
  const [collapsed, setCollapsed] = useState(false);
  const [creating, setCreating] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (to: string) => pathname === to || (to !== "/" && pathname.startsWith(to));
  const page = NAV.find((item) => isActive(item.to)) ?? NAV[0];
  const jobs = useJobs();
  const candidates = useCandidates();
  const error = jobs.error ?? candidates.error;

  useEffect(() => {
    document.title = `${page.label} · HireStages`;
  }, [page.label]);

  return (
    <div className="flex min-h-screen w-full bg-background">
      <JobDialog open={creating} onOpenChange={setCreating} />
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all md:flex",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className="flex h-16 items-center gap-2 px-4">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-elegant)]">
            <Sparkles className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight">HireStages</div>
              <div className="truncate text-[11px] text-sidebar-foreground/60">ATS Platform</div>
            </div>
          )}
        </div>

        <nav aria-label="Main" className="flex-1 space-y-1 px-2 py-2">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              aria-label={label}
              title={collapsed ? label : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                isActive(to)
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          ))}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <Button
            variant="ghost"
            size="sm"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="w-full justify-start text-sidebar-foreground/80 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
            onClick={() => setCollapsed((c) => !c)}
          >
            <Menu className="h-4 w-4" />
            {!collapsed && <span className="ml-2 text-xs">Collapse</span>}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
              {page.title}
            </h1>
          </div>
          <HeaderSearch />
          <Notifications />
          <Button
            onClick={() => setCreating(true)}
            className="hidden shrink-0 rounded-lg bg-primary text-primary-foreground shadow-[var(--shadow-elegant)] hover:opacity-95 sm:inline-flex"
          >
            <Plus className="mr-1.5 h-4 w-4" /> Post New Job
          </Button>
          <AccountMenu user={user} />
        </header>

        <nav
          aria-label="Main, small screens"
          className="flex items-center gap-1 overflow-x-auto border-b border-border bg-background/60 px-3 py-2 md:hidden"
        >
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium",
                isActive(to)
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Link>
          ))}
        </nav>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {error && (
            <p
              role="alert"
              className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
            >
              The data could not be loaded: {error.message}
            </p>
          )}
          <Outlet />
        </main>
        <DemoNote />
      </div>
    </div>
  );
}

function AccountMenu({ user }: { user: string | null }) {
  const { auth } = useStore();
  const navigate = useNavigate();
  const name = user ?? DEMO_RECRUITER;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={`Account: ${name}`}
          className="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-secondary"
        >
          <Avatar className="h-8 w-8 border border-border">
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="hidden text-left leading-tight sm:block">
            <div className="max-w-40 truncate text-xs font-medium">{name}</div>
            <div className="text-[10px] text-muted-foreground">Recruiting Lead</div>
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>My account</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void navigate({ to: "/settings" })}>
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() =>
            toast.info(
              auth
                ? "Team members are the users listed in the recruiters table of your database."
                : `The demo has one recruiter, ${DEMO_RECRUITER}.`,
            )
          }
        >
          Team members
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => toast.info("HireStages is free, so there is nothing to bill.")}
        >
          Billing
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() =>
            auth ? void auth.signOut() : toast.info("The demo runs without an account.")
          }
        >
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
