import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data, error } = await supabase.auth.getSession();
    if (data.session) return;
    // Retry once via refreshSession if storage held a refreshable session after transient failure
    if (error) {
      const refreshed = await supabase.auth.refreshSession();
      if (refreshed.data.session) return;
    }
    throw redirect({ to: "/auth", replace: true });
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
