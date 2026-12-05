import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("New password", "Choose a new password for your SnapLoop account."),
  component: Reset,
});

function Reset() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    if (code) {
      void supabase.auth.getSession().then(async ({ data }) => {
        if (!data.session) await supabase.auth.exchangeCodeForSession(code);
      });
    }
  }, []);

  return (
    <main className="mx-auto max-w-sm space-y-5 px-6 py-20">
      <h1 className="text-3xl font-bold">New password</h1>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await supabase.auth.updateUser({ password });
          if (error) setMessage(error.message);
          else await navigate({ to: "/feed", replace: true });
        }}
      >
        <Input
          aria-label="New password"
          type="password"
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" className="w-full">
          Save password
        </Button>
      </form>
      <p role="status" className="text-sm">
        {message}
      </p>
    </main>
  );
}
