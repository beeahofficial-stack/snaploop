import { useState, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AuthScreen() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [credentialHint, setCredentialHint] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) void navigate({ to: "/feed", replace: true });
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) void navigate({ to: "/feed", replace: true });
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setCredentialHint(false);
    const cleanEmail = email.trim();
    try {
      if (mode === "reset") {
        const r = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
        });
        if (r.error) throw r.error;
        setMessage("Check your email for the password-reset link.");
      } else if (mode === "signup") {
        const r = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (r.error) throw r.error;
        if (
          r.data.user &&
          Array.isArray(r.data.user.identities) &&
          r.data.user.identities.length === 0
        ) {
          setMessage(
            'An account with this email already exists. Try signing in below, using "Continue with Google", or resetting your password.',
          );
          return;
        }
        if (r.data.session) {
          qc.setQueryData(["session"], r.data.session);
          await qc.invalidateQueries();
          await navigate({ to: "/feed", replace: true });
          return;
        }
        setMessage("Check your email to confirm your account, then sign in.");
      } else {
        const r = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (r.error) {
          const msg = r.error.message.toLowerCase();
          if (msg.includes("invalid login credentials") || msg.includes("invalid_credentials")) {
            setCredentialHint(true);
            setMessage(
              'Incorrect email or password. If you signed up with Google, tap "Continue with Google" below — or use "Forgot password?" to set a password.',
            );
            return;
          }
          throw r.error;
        }
        qc.setQueryData(["session"], r.data.session);
        await qc.invalidateQueries();
        await navigate({ to: "/feed", replace: true });
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not sign in. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function googleSignIn() {
    setBusy(true);
    setMessage("");
    setCredentialHint(false);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not start sign-in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-7 py-10">
      <div className="mb-8 text-center">
        <img
          src="/snaploop-logo.png"
          alt="SnapLoop sloth"
          className="mx-auto mb-2 size-28 rounded-full object-cover"
        />
        <h1 className="wordmark text-5xl">Snap<span className="wordmark-loop">Loop</span></h1>
        <p className="mt-3 text-muted-foreground">Your little comfort zone.</p>
      </div>

      <h2 className="mb-5 text-xl font-semibold">
        {mode === "signup"
          ? "Create your account"
          : mode === "reset"
            ? "Reset password"
            : "Welcome back"}
      </h2>

      <form onSubmit={submit} className="space-y-4">
        {mode === "signup" && (
          <label className="block space-y-2 text-sm">
            Display name
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Your name"
            />
          </label>
        )}
        <label className="block space-y-2 text-sm">
          Email
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
          />
        </label>
        {mode !== "reset" && (
          <label className="block space-y-2 text-sm">
            Password
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </label>
        )}
        <Button className="h-11 w-full rounded-xl" disabled={busy} type="submit">
          {busy
            ? "Please wait…"
            : mode === "signup"
              ? "Create account"
              : mode === "reset"
                ? "Send reset link"
                : "Sign in"}
        </Button>
      </form>

      {message && (
        <div
          role="status"
          className={
            credentialHint
              ? "mt-4 rounded-xl border border-border/50 bg-secondary/45 p-3 text-xs leading-relaxed text-foreground"
              : "mt-4 text-sm text-foreground"
          }
        >
          <p>{message}</p>
          {credentialHint && mode === "signin" && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="default"
                className="h-8 rounded-lg text-xs"
                disabled={busy}
                onClick={() => void googleSignIn()}
              >
                Continue with Google
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 rounded-lg text-xs"
                onClick={() => {
                  setMode("reset");
                  setMessage("");
                  setCredentialHint(false);
                }}
              >
                Set / Reset password
              </Button>
            </div>
          )}
        </div>
      )}

      {mode === "signin" && (
        <Button
          variant="link"
          onClick={() => {
            setMode("reset");
            setMessage("");
            setCredentialHint(false);
          }}
          className="mt-2"
        >
          Forgot password?
        </Button>
      )}

      {mode !== "reset" && (
        <>
          <div className="my-5 flex items-center gap-3 text-sm text-muted-foreground">
            <div className="h-px flex-1 bg-border/30" />
            or
            <div className="h-px flex-1 bg-border/30" />
          </div>
          <Button
            variant="outline"
            className="h-11 w-full"
            disabled={busy}
            onClick={() => void googleSignIn()}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            Continue with Google
          </Button>
        </>
      )}

      <Button
        variant="link"
        className="mt-5"
        onClick={() => {
          setMode(mode === "signin" ? "signup" : "signin");
          setMessage("");
          setCredentialHint(false);
        }}
      >
        {mode === "signin" ? "New here? Create an account" : "Back to sign in"}
      </Button>
      <Link to="/games-public" className="mt-4 text-center text-sm text-muted-foreground underline">
        Browse the games
      </Link>
    </main>
  );
}
