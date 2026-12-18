import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Settings, Camera, Trophy, Plus, Pencil, Leaf, Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, Wordmark } from "./AppShell";
import { UserAvatar } from "./UserAvatar";
import { MediaImage } from "./MediaImage";
import { PostCard } from "./PostCard";
import { FollowButton } from "./FollowButton";
import { InstallAppButton } from "./InstallApp";
import { useMe } from "@/hooks/use-me";
import {
  useProfileByUsername,
  useUserPosts,
  useFollowingIds,
  useFollowingUsers,
  useFollowerUsers,
  useUpdateProfile,
  useBestScores,
  type Profile,
  type FeedPost,
} from "@/lib/social";
import { uploadImage } from "@/lib/media";
import {
  COMFORT_THEMES,
  STICKERS,
  MOODS,
  AVATAR_FRAMES,
  themeClass,
  frameClass,
} from "@/lib/prefs";
import { GAMES } from "@/games/catalog";

export function ProfileScreen({ username }: { username: string }) {
  const q = useProfileByUsername(username);
  const posts = useUserPosts(q.data?.profile.id);
  const snaps = posts.data ?? [];
  const [edit, setEdit] = useState(false);
  const [decorate, setDecorate] = useState(false);
  const [listModal, setListModal] = useState<"followers" | "following" | null>(null);
  const [tab, setTab] = useState<"snaps" | "games">("snaps");
  const [selected, setSelected] = useState<FeedPost | null>(null);
  const scores = useBestScores(q.data?.profile.id);
  const data = q.data;

  if (q.isPending) return <p className="p-8">Loading profile…</p>;
  if (!data) return <p className="p-8">Profile not found.</p>;

  const p = data.profile;

  return (
    <>
      <PageHeader
        title={<Wordmark />}
        hideOnScroll
        right={
          data.isMe ? (
            <Button asChild size="icon" variant="ghost">
              <Link to="/settings" aria-label="Settings">
                <Settings />
              </Link>
            </Button>
          ) : undefined
        }
      />

      {p.banner_url && (
        <MediaImage path={p.banner_url} alt={`${p.username}'s banner`} className="h-32 w-full" />
      )}

      <section
        className={`mx-3 mt-2 rounded-3xl px-4 pb-7 text-center sm:mx-6 sm:px-6 ${themeClass(p.style_prefs.comfortTheme)}`}
      >
        <div className="pt-5">
          <UserAvatar
            src={p.avatar_url}
            name={p.full_name || p.username}
            className={`mx-auto mb-3 size-24 text-4xl ${frameClass(p.style_prefs.avatarFrame)}`}
          />
        </div>
        <h2 className="text-xl font-bold">{p.full_name || p.username}</h2>
        <p className="mt-1 text-sm text-muted-foreground">@{p.username}</p>

        {p.style_prefs.showMood && p.style_prefs.moodEmoji && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-card/80 px-3 py-1 text-sm">
            {p.style_prefs.moodEmoji} {p.style_prefs.moodLabel || "Feeling"}
          </p>
        )}

        <div className="my-6 grid grid-cols-3">
          {Object.entries(data.counts).map(([key, n]) =>
            key === "followers" || key === "following" ? (
              <button
                key={key}
                type="button"
                onClick={() => setListModal(key)}
                aria-label={`View ${n} ${key}`}
                className="group cursor-pointer rounded-xl py-1 transition-colors hover:bg-card/60"
              >
                <strong className="block text-2xl font-medium group-hover:underline">{n}</strong>
                <span className="text-sm underline-offset-2 group-hover:underline">{key}</span>
              </button>
            ) : (
              <div key={key} className="py-1">
                <strong className="block text-2xl font-medium">{n}</strong>
                <span className="text-sm">{key}</span>
              </div>
            ),
          )}
        </div>

        <p className="whitespace-pre-wrap text-sm leading-relaxed">
          {p.bio || "A little corner of the internet."}
        </p>
        {p.style_prefs.comfortStatus && (
          <p className="mt-3 text-sm italic text-muted-foreground">{p.style_prefs.comfortStatus}</p>
        )}
        {p.style_prefs.stickers.length > 0 && (
          <p className="mt-3 text-2xl">{p.style_prefs.stickers.join(" ")}</p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          {data.isMe ? (
            <>
              <Button
                variant="default"
                className="h-auto min-h-12 whitespace-normal rounded-xl bg-deep py-3 text-deep-foreground"
                onClick={() => setEdit(true)}
              >
                <Pencil />
                Edit profile
              </Button>
              <Button
                variant="secondary"
                className="h-auto min-h-12 whitespace-normal rounded-xl py-3"
                onClick={() => setDecorate(true)}
              >
                <Leaf />
                Decorate
                <br />
                Comfort Zone
              </Button>
            </>
          ) : (
            <FollowButton
              targetId={p.id}
              following={data.following}
              size="default"
              className="col-span-2 h-11"
            />
          )}
        </div>
      </section>

      {data.isMe && (
        <div className="mx-3 mt-3 sm:mx-6">
          <InstallAppButton variant="card" />
        </div>
      )}

      <div className="border-t border-border/25 px-4 pt-5">
        <div className="mb-5 grid grid-cols-2 gap-3">
          <Button variant={tab === "snaps" ? "outline" : "ghost"} onClick={() => setTab("snaps")}>
            <Camera />
            Snaps
          </Button>
          {(data.isMe || p.style_prefs.showAchievements) && (
            <Button
              variant={tab === "games" ? "outline" : "ghost"}
              onClick={() => setTab("games")}
              className="whitespace-normal"
            >
              <Trophy />
              Game Achievements
            </Button>
          )}
        </div>

        {tab === "snaps" ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              {snaps.map((post) => (
                <Button
                  key={post.id}
                  variant="ghost"
                  className="relative aspect-square h-auto overflow-hidden rounded-xl border border-border/40 p-0"
                  onClick={() => setSelected(post)}
                  aria-label="Open snap"
                >
                  {post.image_url ? (
                    <MediaImage
                      path={post.image_url}
                      alt={post.caption || "Snap"}
                      className="size-full"
                    />
                  ) : (
                    <span
                      data-testid="text-snap"
                      className="flex size-full flex-col items-center justify-center gap-1.5 bg-accent/50 p-2 text-center whitespace-normal"
                    >
                      <span className="line-clamp-3 w-full text-xs font-semibold leading-snug wrap-break-word">
                        {post.caption}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <Heart
                          className="size-3.5"
                          fill={post.liked ? "currentColor" : "none"}
                        />
                        {post.like_count}
                      </span>
                    </span>
                  )}
                </Button>
              ))}
            </div>
            {snaps.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">No snaps yet.</p>
            )}
            {data.isMe && (
              <div className="mt-5 text-center">
                <Button variant="secondary" asChild>
                  <Link to="/create">
                    <Plus />
                    Add a snap
                  </Link>
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-2">
            {GAMES.filter((g) => (scores.data?.[g.id] ?? 0) > 0).map((g) => (
              <div
                className="flex items-center justify-between border-b border-border/20 py-3"
                key={g.id}
              >
                <span>
                  {g.emoji} {g.name}
                </span>
                <strong>{scores.data?.[g.id]}</strong>
              </div>
            ))}
            {!Object.keys(scores.data ?? {}).length && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Your game achievements start with a play.
              </p>
            )}
          </div>
        )}
      </div>

      <Dialog
        open={!!selected}
        onOpenChange={(v) => {
          if (!v) setSelected(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Snap</DialogTitle>
          </DialogHeader>
          {selected && <PostCard post={selected} />}
        </DialogContent>
      </Dialog>

      <FollowListDialog
        userId={p.id}
        isMe={data.isMe}
        mode={listModal}
        onClose={() => setListModal(null)}
      />

      {edit && <EditProfile profile={p} onClose={() => setEdit(false)} />}
      {decorate && <Decorate profile={p} onClose={() => setDecorate(false)} />}
    </>
  );
}

function FollowListDialog({
  userId,
  isMe,
  mode,
  onClose,
}: {
  userId: string;
  isMe: boolean;
  mode: "followers" | "following" | null;
  onClose: () => void;
}) {
  const me = useMe();
  const followingIds = useFollowingIds();
  const followingUsers = useFollowingUsers(userId, mode === "following");
  const followerUsers = useFollowerUsers(userId, mode === "followers");
  const listQuery = mode === "followers" ? followerUsers : followingUsers;
  const myFollowingSet = new Set(followingIds.data ?? []);

  return (
    <Dialog
      open={!!mode}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "followers" ? "Followers" : "Following"}</DialogTitle>
        </DialogHeader>
        <div className="max-h-80 space-y-2 overflow-y-auto py-1">
          {listQuery.isPending ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {mode === "followers" ? "Loading followers…" : "Loading followed users…"}
            </p>
          ) : listQuery.isError ? (
            <p className="py-6 text-center text-sm text-destructive">
              {listQuery.error instanceof Error
                ? listQuery.error.message
                : `Could not load ${mode ?? "users"}.`}
            </p>
          ) : !listQuery.data?.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {mode === "followers" ? "No followers yet." : "Not following anyone yet."}
            </p>
          ) : (
            listQuery.data.map((person) => (
              <div
                key={person.id}
                className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-muted/40"
              >
                <Link
                  to="/profile/$username"
                  params={{ username: person.username }}
                  onClick={onClose}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <UserAvatar src={person.avatar_url} name={person.full_name || person.username} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{person.full_name || person.username}</p>
                    <p className="truncate text-sm text-muted-foreground">@{person.username}</p>
                  </div>
                </Link>
                {mode === "following" && isMe ? (
                  <FollowButton
                    targetId={person.id}
                    following={true}
                    labelWhenFollowing="Unfollow"
                  />
                ) : (
                  me.data?.id &&
                  me.data.id !== person.id && (
                    <FollowButton targetId={person.id} following={myFollowingSet.has(person.id)} />
                  )
                )}
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditProfile({ profile: p, onClose }: { profile: Profile; onClose: () => void }) {
  const update = useUpdateProfile();
  const [name, setName] = useState(p.full_name ?? "");
  const [username, setUsername] = useState(p.username);
  const [bio, setBio] = useState(p.bio ?? "");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const avatar_url = avatar ? await uploadImage(p.id, avatar) : p.avatar_url;
              const banner_url = banner ? await uploadImage(p.id, banner) : p.banner_url;
              await update.mutateAsync({
                full_name: name.trim(),
                username: username.toLowerCase().trim(),
                bio: bio.trim(),
                avatar_url,
                banner_url,
              });
              toast.success("Profile saved");
              onClose();
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Could not save profile");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block space-y-1 text-sm">
            Display name
            <Input
              aria-label="Display name"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="block space-y-1 text-sm">
            Username
            <Input
              required
              pattern="[a-z0-9_]{3,30}"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-label="Username"
            />
          </label>
          <label className="block space-y-1 text-sm">
            Bio
            <Textarea
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              aria-label="Bio"
            />
          </label>
          <label className="block text-sm">
            Avatar
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => setAvatar(e.target.files?.[0] ?? null)}
            />
          </label>
          <label className="block text-sm">
            Banner
            <Input
              type="file"
              accept="image/*"
              onChange={(e) => setBanner(e.target.files?.[0] ?? null)}
            />
          </label>
          <Button className="w-full" disabled={busy} type="submit">
            {busy ? "Saving…" : "Save changes"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Decorate({ profile: p, onClose }: { profile: Profile; onClose: () => void }) {
  const update = useUpdateProfile();
  const [prefs, setPrefs] = useState(p.style_prefs);
  const [bio, setBio] = useState(p.bio ?? "");
  const [tab, setTab] = useState<"theme" | "mood" | "bio" | "stickers" | "frame">("theme");
  const tabs = [
    ["theme", "🎨 Theme"],
    ["mood", "😊 Mood"],
    ["bio", "✏️ Bio"],
    ["stickers", "✨ Stickers"],
    ["frame", "🖼️ Frame"],
  ] as const;

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Decorate your comfort zone 🦥</DialogTitle>
        </DialogHeader>

        <div className={`rounded-2xl p-4 text-center ${themeClass(prefs.comfortTheme)}`}>
          <UserAvatar
            src={p.avatar_url}
            name={p.full_name || p.username}
            className={`mx-auto mb-2 size-16 text-2xl ${frameClass(prefs.avatarFrame)}`}
          />
          <p className="font-bold">{p.full_name || p.username}</p>
          {prefs.showMood && (
            <p className="text-sm">
              {prefs.moodEmoji} {prefs.moodLabel || "Feeling"}
            </p>
          )}
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {bio || "A little corner of the internet."}
          </p>
          {prefs.stickers.length > 0 && <p className="mt-1 text-lg">{prefs.stickers.join(" ")}</p>}
        </div>

        <div className="no-scrollbar flex gap-1 overflow-x-auto pb-1">
          {tabs.map(([id, l]) => (
            <Button
              key={id}
              size="sm"
              variant={tab === id ? "default" : "ghost"}
              className="shrink-0 rounded-full"
              onClick={() => setTab(id)}
            >
              {l}
            </Button>
          ))}
        </div>

        {tab === "theme" && (
          <div className="grid grid-cols-3 gap-2">
            {COMFORT_THEMES.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => setPrefs({ ...prefs, comfortTheme: t.id })}
                className={`flex aspect-square flex-col items-center justify-end rounded-2xl border-2 p-2 text-xs font-medium ${t.className} ${
                  prefs.comfortTheme === t.id ? "border-primary" : "border-border/25"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {tab === "mood" && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              {MOODS.map((m) => (
                <button
                  type="button"
                  key={m.label}
                  onClick={() =>
                    setPrefs({ ...prefs, moodEmoji: m.emoji, moodLabel: m.label, showMood: true })
                  }
                  className={`flex flex-col items-center rounded-xl border-2 p-2 text-xs ${
                    prefs.moodLabel === m.label
                      ? "border-primary bg-secondary"
                      : "border-transparent bg-muted"
                  }`}
                >
                  <span className="text-2xl">{m.emoji}</span>
                  {m.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={prefs.showMood}
                onChange={(e) => setPrefs({ ...prefs, showMood: e.target.checked })}
              />
              Show my mood on my profile
            </label>
            <label className="block space-y-1 text-sm">
              A little status
              <Input
                value={prefs.comfortStatus}
                maxLength={150}
                placeholder="Sipping chai and vibing…"
                onChange={(e) => setPrefs({ ...prefs, comfortStatus: e.target.value })}
              />
            </label>
          </div>
        )}

        {tab === "bio" && (
          <label className="block space-y-1 text-sm">
            Your bio
            <Textarea
              maxLength={300}
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              aria-label="Bio"
            />
            <span className="block text-right text-xs text-muted-foreground">{bio.length}/300</span>
          </label>
        )}

        {tab === "stickers" && (
          <div className="grid grid-cols-6 gap-2">
            {STICKERS.map((s) => (
              <Button
                variant={prefs.stickers.includes(s) ? "secondary" : "ghost"}
                className="text-xl"
                size="icon"
                key={s}
                onClick={() =>
                  setPrefs({
                    ...prefs,
                    stickers: prefs.stickers.includes(s)
                      ? prefs.stickers.filter((x) => x !== s)
                      : [...prefs.stickers, s].slice(-8),
                  })
                }
              >
                {s}
              </Button>
            ))}
          </div>
        )}

        {tab === "frame" && (
          <div className="grid grid-cols-5 gap-3">
            {AVATAR_FRAMES.map((f) => (
              <button
                type="button"
                key={f.id}
                onClick={() => setPrefs({ ...prefs, avatarFrame: f.id })}
                className={`flex flex-col items-center gap-2 rounded-xl p-2 text-xs ${
                  prefs.avatarFrame === f.id ? "bg-secondary" : ""
                }`}
              >
                <span className={`size-9 rounded-full bg-muted ${f.className}`} />
                {f.label}
              </button>
            ))}
          </div>
        )}

        <Button
          disabled={update.isPending}
          onClick={() =>
            update.mutate(
              { style_prefs: prefs, bio: bio.trim() },
              {
                onSuccess: () => {
                  toast.success("Comfort zone saved 🌿");
                  onClose();
                },
                onError: () => toast.error("Could not save"),
              },
            )
          }
        >
          {update.isPending ? "Saving…" : "Save comfort zone"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
