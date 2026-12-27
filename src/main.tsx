import "./styles.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "@/components/ui/sonner";
import { createDemoStore } from "@/data/demo-store";
import { StoreContext, type Store } from "@/data/store";
import { createAppRouter } from "./router";

async function openStore(): Promise<Store> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url && key) {
    const { createSupabaseStore } = await import("@/data/supabase-store");
    return createSupabaseStore(url, key);
  }
  return createDemoStore(browserStorage());
}

/** Reading window.localStorage throws when the browser blocks it. */
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

void openStore().then((store) => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <StoreContext.Provider value={store}>
        <QueryClientProvider client={new QueryClient()}>
          <RouterProvider router={createAppRouter()} />
          <Toaster />
        </QueryClientProvider>
      </StoreContext.Provider>
    </StrictMode>,
  );
});
