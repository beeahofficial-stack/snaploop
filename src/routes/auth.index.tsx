import { createFileRoute, redirect } from "@tanstack/react-router";
import { AuthScreen } from "@/components/app/AuthScreen";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/auth/")({
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/feed", replace: true });
  },
  head: () => pageHead("Sign in", "Sign in or create your SnapLoop account."),
  component: AuthScreen,
});
