import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "media";

export async function uploadImage(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file");
  if (file.size > 10 * 1024 * 1024) throw new Error("Image must be under 10 MB");
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

function upgradeGoogleAvatarUrl(url: string): string {
  // Google OAuth defaults avatar URLs to =s96-c; request 256px for crisp HiDPI rendering
  if (/googleusercontent\.com/i.test(url)) {
    return url.replace(/=s\d+(-c)?$/i, "=s256$1");
  }
  return url;
}

/** Stored values are either full URLs (e.g. Google avatars) or paths in the private media bucket. */
export function useMediaUrl(value: string | null | undefined) {
  const isPath = !!value && !/^https?:\/\//.test(value);
  const q = useQuery({
    queryKey: ["media-url", value],
    enabled: isPath,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(value!, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (!value) return null;
  return isPath ? (q.data ?? null) : upgradeGoogleAvatarUrl(value);
}
