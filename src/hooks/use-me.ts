import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { normalizePrefs, DEFAULT_PREFS } from "@/lib/prefs";
import type { Profile } from "@/lib/social";

function withTimeout<T>(promise: PromiseLike<T>, ms = 8000): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Profile request timed out. Check the Supabase connection.")), ms),
    ),
  ]);
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    retry: false,
    queryFn: async (): Promise<Profile> => {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const user = sessionData.session?.user;
      if (!user) throw new Error("Not signed in");

      const profileResult = await withTimeout(
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      );
      if (profileResult.error) throw profileResult.error;

      if (profileResult.data) {
        return { ...profileResult.data, style_prefs: normalizePrefs(profileResult.data.style_prefs) };
      }

      const emailName = user.email?.split("@")[0] ?? "user";
      const username = emailName.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 30) || "user";
      const metaName: unknown = user.user_metadata?.["full_name"];
      const fullName = typeof metaName === "string"
        ? metaName
        : user.email?.split("@")[0] ?? "SnapLoop User";

      const created = await withTimeout(
        supabase.from("profiles").insert({
          id: user.id,
          username,
          full_name: fullName,
          bio: null,
          avatar_url: null,
          banner_url: null,
          style_prefs: DEFAULT_PREFS,
        }).select("*").single(),
      );
      if (created.error) throw created.error;
      return { ...created.data, style_prefs: normalizePrefs(created.data.style_prefs) };
    },
  });
}
