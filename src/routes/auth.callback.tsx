import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/auth/callback")({
  head: () => pageHead("Confirm account", "Confirm your email and return to SnapLoop."),
  component: Callback,
});

function Callback() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      const params = new URLSearchParams(window.location.search);
      const oauthError = params.get("error_description") || params.get("error");
      if (oauthError) {
        if (active) setError(oauthError);
        return;
      }

      // Check if detectSessionInUrl already processed the callback before calling exchangeCodeForSession
      let { data } = await supabase.auth.getSession();
      const code = params.get("code");
      if (!data.session && code) {
        const exchanged = await supabase.auth.exchangeCodeForSession(code);
        if (exchanged.error) {
          // Re-check once in case auto-detection finished concurrently
          const retry = await supabase.auth.getSession();
          data = retry.data;
          if (!data.session) {
            if (active) setError(exchanged.error.message);
            return;
          }
        } else {
          data = { session: exchanged.data.session };
        }
      }

      if (!active) return;
      if (data.session) {
        await qc.invalidateQueries();
        const recovery =
          window.location.hash.includes("type=recovery") || params.get("type") === "recovery";
        await navigate({
          to: recovery ? "/reset-password" : "/feed",
          replace: true,
        });
      } else {
        setError("This link has expired. Please request a new email or sign in again.");
      }
    })();

    return () => {
      active = false;
    };
  }, [navigate, qc]);

  return <div className="p-8 text-center text-sm">{error || "Signing you in…"}</div>;
}
