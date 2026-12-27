import {
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  type RouterHistory,
} from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { NotFound } from "@/components/NotFound";
import { ApplyPage } from "@/pages/ApplyPage";
import { CareersPage } from "@/pages/CareersPage";
import { CandidatesPage } from "@/pages/CandidatesPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { JobsPage } from "@/pages/JobsPage";
import { SettingsPage } from "@/pages/SettingsPage";

const root = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFound,
});

// Recruiter pages share the shell. Careers pages are public and stand alone.
const recruiter = createRoute({ getParentRoute: () => root, id: "recruiter", component: AppShell });

const routeTree = root.addChildren([
  recruiter.addChildren([
    createRoute({ getParentRoute: () => recruiter, path: "/", component: DashboardPage }),
    createRoute({
      getParentRoute: () => recruiter,
      path: "/jobs",
      component: JobsPage,
      validateSearch: (search): { q?: string } =>
        search.q === undefined ? {} : { q: String(search.q) },
    }),
    createRoute({
      getParentRoute: () => recruiter,
      path: "/candidates",
      component: CandidatesPage,
      validateSearch: (search): { candidate?: string } =>
        typeof search.candidate === "string" ? { candidate: search.candidate } : {},
    }),
    createRoute({
      getParentRoute: () => recruiter,
      path: "/analytics",
      component: lazyRouteComponent(() => import("@/pages/AnalyticsPage"), "AnalyticsPage"),
    }),
    createRoute({ getParentRoute: () => recruiter, path: "/settings", component: SettingsPage }),
  ]),
  createRoute({ getParentRoute: () => root, path: "/careers", component: CareersPage }),
  createRoute({ getParentRoute: () => root, path: "/careers/$jobId", component: ApplyPage }),
]);

export function createAppRouter(history: RouterHistory = createHashHistory()) {
  return createRouter({ routeTree, history, scrollRestoration: true });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
