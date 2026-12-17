import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AuthScreen } from "@/components/app/AuthScreen";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "SnapLoop",
      "Share snaps, follow friends and play 30+ mini-games in your comfort zone.",
    ),
  component: Index,
});

function Index() {
  const { data } = useQuery({
    queryKey: ["session"],
    staleTime: 0,
    queryFn: async () => (await supabase.auth.getSession()).data.session,
  });

  return data ? <Navigate to="/feed" replace /> : <AuthScreen />;
}
