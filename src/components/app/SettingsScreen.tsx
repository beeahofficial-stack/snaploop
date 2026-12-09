import { useState, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LogOut, UserRound, Shield, Bell, Palette } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "./AppShell";
import { InstallAppButton } from "./InstallApp";
import { useMe } from "@/hooks/use-me";
import { useUpdateProfile } from "@/lib/social";
import { supabase } from "@/integrations/supabase/client";
import { getStoredTheme, setTheme, type ThemeMode } from "@/lib/theme";
import type { StylePrefs } from "@/lib/prefs";

export function SettingsScreen() {
  const me = useMe();
  const update = useUpdateProfile();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [theme, setMode] = useState<ThemeMode>("light");
  const [busy, setBusy] = useState(false);

  useEffect(() => setMode(getStoredTheme()), []);

  function toggle(key: keyof StylePrefs, value: boolean) {
    if (!me.data) return;
    update.mutate(
      { style_prefs: { ...me.data.style_prefs, [key]: value } },
      { onError: () => toast.error("Could not save setting") },
    );
  }

  return (
    <>
      <PageHeader
        title="Settings"
        left={
          <Button asChild variant="ghost" size="icon">
            <Link to="/me" aria-label="Back to profile">
              <ArrowLeft />
            </Link>
          </Button>
        }
      />
      <main className="space-y-8 px-6 py-5">
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <UserRound />
            Account
          </h2>
          <Button asChild variant="outline" className="w-full justify-between">
            <Link to="/me">
              Edit profile<span>→</span>
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="mt-3 w-full justify-between"
            onClick={async () => {
              const { data } = await supabase.auth.getUser();
              if (data.user?.email) {
                const { error } = await supabase.auth.resetPasswordForEmail(data.user.email, {
                  redirectTo: `${window.location.origin}/reset-password`,
                });
                if (error) toast.error(error.message);
                else toast.success("Password reset email sent");
              }
            }}
          >
            Change password<span>→</span>
          </Button>
        </section>

        <section>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <Palette />
            Appearance
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {(["light", "dark"] as const).map((t) => (
              <Button
                key={t}
                variant={theme === t ? "secondary" : "outline"}
                onClick={() => {
                  setTheme(t);
                  setMode(t);
                }}
              >
                {t === "light" ? "Cream daylight" : "Forest night"}
              </Button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <Bell />
            Notifications
          </h2>
          {(
            [
              ["notifyLikes", "Likes"],
              ["notifyComments", "Comments"],
              ["notifyFollows", "New followers"],
            ] as const
          ).map(([key, label]) => (
            <SettingRow
              key={key}
              label={label}
              checked={me.data?.style_prefs[key] ?? true}
              onChange={(v) => toggle(key, v)}
              disabled={update.isPending}
            />
          ))}
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <Shield />
            Profile preferences
          </h2>
          <SettingRow
            label="Show my mood"
            checked={me.data?.style_prefs.showMood ?? true}
            onChange={(v) => toggle("showMood", v)}
            disabled={update.isPending}
          />
          <SettingRow
            label="Show game achievements"
            checked={me.data?.style_prefs.showAchievements ?? true}
            onChange={(v) => toggle("showAchievements", v)}
            disabled={update.isPending}
          />
          <label className="mt-4 block text-sm">
            Feed preference
            <select
              aria-label="Feed preference"
              className="mt-2 w-full rounded-lg border border-input bg-background p-3"
              value={me.data?.style_prefs.feedMode ?? "latest"}
              onChange={(e) => {
                if (me.data) {
                  update.mutate({
                    style_prefs: {
                      ...me.data.style_prefs,
                      feedMode: e.target.value === "following" ? "following" : "latest",
                    },
                  });
                }
              }}
            >
              <option value="latest">Latest snaps</option>
              <option value="following">People I follow</option>
            </select>
          </label>
        </section>

        <InstallAppButton variant="card" />

        <Button
          variant="outline"
          disabled={busy}
          className="w-full"
          onClick={async () => {
            setBusy(true);
            await qc.cancelQueries();
            qc.clear();
            await supabase.auth.signOut();
            await navigate({ to: "/auth", replace: true });
          }}
        >
          <LogOut />
          {busy ? "Signing out…" : "Sign out"}
        </Button>

        <p className="text-center text-xs text-muted-foreground">SnapLoop · a little more cozy</p>
      </main>
    </>
  );
}

function SettingRow({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled: boolean;
}) {
  return (
    <label className="flex items-center justify-between border-b border-border/20 py-4 text-sm">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} disabled={disabled} />
    </label>
  );
}
