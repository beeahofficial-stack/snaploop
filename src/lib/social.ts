import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { normalizePrefs, type StylePrefs } from "@/lib/prefs";

export type Profile = Omit<Tables<"profiles">, "style_prefs"> & { style_prefs: StylePrefs };
export type ProfileLite = Pick<Tables<"profiles">, "id" | "username" | "full_name" | "avatar_url">;

export type FeedPost = Tables<"posts"> & {
  author: ProfileLite;
  like_count: number;
  comment_count: number;
  liked: boolean;
  saved: boolean;
};

const POST_SELECT =
  "*, author:profiles!posts_user_id_fkey(id, username, full_name, avatar_url), likes(count), comments(count)";

type RawPost = Tables<"posts"> & {
  author: ProfileLite | null;
  likes: { count: number }[];
  comments: { count: number }[];
};

async function currentUserId() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  return data.user.id;
}

async function decorate(raw: RawPost[], uid: string): Promise<FeedPost[]> {
  const ids = raw.map((p) => p.id);
  if (ids.length === 0) return [];
  const [likes, saved] = await Promise.all([
    supabase.from("likes").select("post_id").eq("user_id", uid).in("post_id", ids),
    supabase.from("saved_posts").select("post_id").eq("user_id", uid).in("post_id", ids),
  ]);
  const likedSet = new Set((likes.data ?? []).map((l) => l.post_id));
  const savedSet = new Set((saved.data ?? []).map((s) => s.post_id));
  return raw
    .filter((p) => p.author)
    .map((p) => ({
      ...p,
      author: p.author!,
      like_count: p.likes[0]?.count ?? 0,
      comment_count: p.comments[0]?.count ?? 0,
      liked: likedSet.has(p.id),
      saved: savedSet.has(p.id),
    }));
}

export function useFeed(mode: "latest" | "following") {
  return useQuery({
    queryKey: ["feed", mode],
    queryFn: async () => {
      const uid = await currentUserId();
      let q = supabase
        .from("posts")
        .select(POST_SELECT)
        .order("created_at", { ascending: false })
        .limit(50);
      if (mode === "following") {
        const { data: f } = await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", uid);
        q = q.in("user_id", [uid, ...(f ?? []).map((x) => x.following_id)]);
      }
      const { data, error } = await q;
      if (error) throw error;
      return decorate(data as unknown as RawPost[], uid);
    },
  });
}

export function useUserPosts(userId: string | undefined) {
  return useQuery({
    queryKey: ["user-posts", userId],
    enabled: !!userId,
    queryFn: async () => {
      const uid = await currentUserId();
      const { data, error } = await supabase
        .from("posts")
        .select(POST_SELECT)
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return decorate(data as unknown as RawPost[], uid);
    },
  });
}

export function useProfileByUsername(username: string) {
  return useQuery({
    queryKey: ["profile", username],
    queryFn: async () => {
      const uid = await currentUserId();
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const [posts, followers, following, iFollow] = await Promise.all([
        supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", data.id),
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", data.id),
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("follower_id", data.id),
        supabase
          .from("follows")
          .select("id")
          .eq("follower_id", uid)
          .eq("following_id", data.id)
          .maybeSingle(),
      ]);
      return {
        profile: { ...data, style_prefs: normalizePrefs(data.style_prefs) } as Profile,
        isMe: data.id === uid,
        counts: {
          posts: posts.count ?? 0,
          followers: followers.count ?? 0,
          following: following.count ?? 0,
        },
        following: !!iFollow.data,
      };
    },
  });
}

// Leftover test accounts that must never be shown to real people.
// Deleting them in the backend is the permanent fix; this keeps them off every list meanwhile.
export const HIDDEN_USERNAMES: readonly string[] = ["user1", "demo"];
const HIDDEN_FILTER = `(${HIDDEN_USERNAMES.join(",")})`;

export function withoutHiddenProfiles<T extends { username: string }>(rows: T[]): T[] {
  return rows.filter((r) => !HIDDEN_USERNAMES.includes(r.username.toLowerCase()));
}

export function useSuggestedPeople() {
  return useQuery({
    queryKey: ["suggested"],
    queryFn: async () => {
      const uid = await currentUserId();
      const { data } = await supabase
        .from("profiles")
        .select("id, username, full_name, avatar_url")
        .neq("id", uid)
        .not("username", "in", HIDDEN_FILTER)
        .order("created_at", { ascending: false })
        .limit(12);
      return withoutHiddenProfiles((data ?? []) as ProfileLite[]);
    },
  });
}

export function useToggleLike() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (post: FeedPost) => {
      const uid = await currentUserId();
      if (post.liked) {
        const { error } = await supabase
          .from("likes")
          .delete()
          .eq("user_id", uid)
          .eq("post_id", post.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("likes").insert({ user_id: uid, post_id: post.id });
        if (error) throw error;
      }
    },
    onMutate: (post) => {
      const patch = (list: FeedPost[] | undefined) =>
        list?.map((p) =>
          p.id === post.id
            ? { ...p, liked: !p.liked, like_count: p.like_count + (p.liked ? -1 : 1) }
            : p,
        );
      qc.setQueriesData<FeedPost[]>({ queryKey: ["feed"] }, patch);
      qc.setQueriesData<FeedPost[]>({ queryKey: ["user-posts"] }, patch);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["user-posts"] });
    },
  });
}

export function useToggleSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (post: FeedPost) => {
      const uid = await currentUserId();
      const res = post.saved
        ? await supabase.from("saved_posts").delete().eq("user_id", uid).eq("post_id", post.id)
        : await supabase.from("saved_posts").insert({ user_id: uid, post_id: post.id });
      if (res.error) throw res.error;
    },
    onMutate: (post) => {
      const patch = (list: FeedPost[] | undefined) =>
        list?.map((p) => (p.id === post.id ? { ...p, saved: !p.saved } : p));
      qc.setQueriesData<FeedPost[]>({ queryKey: ["feed"] }, patch);
      qc.setQueriesData<FeedPost[]>({ queryKey: ["user-posts"] }, patch);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["user-posts"] });
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (postId: string) => {
      const { error } = await supabase.from("posts").delete().eq("id", postId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["user-posts"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useFollowingIds() {
  return useQuery({
    queryKey: ["following-ids"],
    queryFn: async () => {
      const uid = await currentUserId();
      const { data, error } = await supabase
        .from("follows")
        .select("following_id")
        .eq("follower_id", uid);
      if (error) throw error;
      return (data ?? []).map((r) => r.following_id);
    },
  });
}

export function useFollowingUsers(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["following-list", userId],
    enabled: !!userId && enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follows")
        .select("following:profiles!follows_following_id_fkey(id, username, full_name, avatar_url)")
        .eq("follower_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return ((data ?? []) as unknown as { following: ProfileLite | null }[])
        .map((row) => row.following)
        .filter((p): p is ProfileLite => !!p);
    },
  });
}

export function useFollowerUsers(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ["followers-list", userId],
    enabled: !!userId && enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follows")
        .select("follower:profiles!follows_follower_id_fkey(id, username, full_name, avatar_url)")
        .eq("following_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return ((data ?? []) as unknown as { follower: ProfileLite | null }[])
        .map((row) => row.follower)
        .filter((p): p is ProfileLite => !!p);
    },
  });
}

export function useToggleFollow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ targetId, following }: { targetId: string; following: boolean }) => {
      const uid = await currentUserId();
      if (uid === targetId) throw new Error("You cannot follow yourself");
      if (following) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", uid)
          .eq("following_id", targetId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("follows")
          .insert({ follower_id: uid, following_id: targetId });
        if (error && error.code !== "23505") throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["following-ids"] });
      qc.invalidateQueries({ queryKey: ["following-list"] });
      qc.invalidateQueries({ queryKey: ["followers-list"] });
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["search"] });
      qc.invalidateQueries({ queryKey: ["suggested"] });
    },
  });
}

export type CommentRow = Tables<"comments"> & { author: ProfileLite | null };

export function useComments(postId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["comments", postId],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("*, author:profiles!comments_user_id_fkey(id, username, full_name, avatar_url)")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as unknown as CommentRow[];
    },
  });
}

export function useAddComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const uid = await currentUserId();
      const { error } = await supabase
        .from("comments")
        .insert({ user_id: uid, post_id: postId, body });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["comments", postId] });
      qc.invalidateQueries({ queryKey: ["feed"] });
      qc.invalidateQueries({ queryKey: ["user-posts"] });
    },
  });
}

export function useDeleteComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["comments", postId] });
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Omit<Profile, "id" | "created_at">>) => {
      const uid = await currentUserId();
      const { error } = await supabase.from("profiles").update(patch).eq("id", uid);
      if (error) {
        if (error.code === "23505") throw new Error("That username is taken");
        throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}

export function useBestScores(userId: string | undefined) {
  return useQuery({
    queryKey: ["best-scores", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("game_scores")
        .select("game_id, score")
        .eq("user_id", userId!)
        .order("score", { ascending: false })
        .limit(500);
      if (error) throw error;
      const best: Record<string, number> = {};
      for (const r of data) if (best[r.game_id] === undefined) best[r.game_id] = r.score;
      return best;
    },
  });
}

export function useSaveScore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ gameId, score }: { gameId: string; score: number }) => {
      const uid = await currentUserId();
      const { error } = await supabase
        .from("game_scores")
        .insert({ user_id: uid, game_id: gameId, score });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["best-scores"] }),
  });
}

export function useLeaderboard(gameId: string) {
  return useQuery({
    queryKey: ["leaderboard", gameId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("game_scores")
        .select("score, user_id, player:profiles!game_scores_user_id_fkey(username)")
        .eq("game_id", gameId)
        .order("score", { ascending: false })
        .limit(30);
      if (error) throw error;
      const seen = new Set<string>();
      const rows: { username: string; score: number }[] = [];
      for (const r of data as unknown as {
        score: number;
        user_id: string;
        player: { username: string } | null;
      }[]) {
        if (seen.has(r.user_id)) continue;
        seen.add(r.user_id);
        rows.push({ username: r.player?.username ?? "player", score: r.score });
      }
      return rows.slice(0, 5);
    },
  });
}

export type NotificationRow = Tables<"notifications"> & { actor: ProfileLite | null };

export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select(
          "*, actor:profiles!notifications_actor_id_fkey(id, username, full_name, avatar_url)",
        )
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return data as unknown as NotificationRow[];
    },
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ["notifications", "unread"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("read", false);
      return count ?? 0;
    },
  });
}
