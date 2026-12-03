import { Link } from "@tanstack/react-router";
import { Bell, Camera, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "./AppShell";
import { UserAvatar } from "./UserAvatar";
import { PostCard } from "./PostCard";
import { FollowButton } from "./FollowButton";
import { useMe } from "@/hooks/use-me";
import { useFeed, useFollowingIds, useSuggestedPeople, useUnreadCount } from "@/lib/social";

export function FeedScreen() {
  const [mode, setMode] = useState<"latest" | "following">("latest");
  const me = useMe();
  const q = useFeed(mode);
  const people = useSuggestedPeople();
  const followingIds = useFollowingIds();
  const followingSet = new Set(followingIds.data ?? []);
  const unread = useUnreadCount();

  return (
    <>
      <PageHeader
        title="SnapLoop"
        right={
          <Button asChild variant="ghost" size="icon">
            <Link to="/notifications" aria-label="Notifications" className="relative">
              <Bell />
              {(unread.data ?? 0) > 0 && (
                <span className="absolute right-1 top-1 size-2 rounded-full bg-primary" />
              )}
            </Link>
          </Button>
        }
      />

      <div className="flex items-start gap-5 overflow-x-auto px-5 pb-5 pt-2">
        <Link to="/create" className="flex shrink-0 flex-col items-center gap-1.5">
          <div className="relative rounded-full border-2 border-dashed border-primary p-1">
            <UserAvatar
              src={me.data?.avatar_url}
              name={me.data?.full_name}
              className="size-14 text-xl"
            />
            <span className="absolute -bottom-1 -right-1 rounded-full bg-secondary p-1">
              <Plus className="size-4" />
            </span>
          </div>
          <span className="text-xs">You</span>
        </Link>

        {people.data?.slice(0, 6).map((p) => (
          <div key={p.id} className="flex shrink-0 flex-col items-center gap-1.5">
            <Link
              to="/profile/$username"
              params={{ username: p.username }}
              className="flex flex-col items-center gap-1.5"
            >
              <div className="rounded-full border-2 border-border p-1">
                <UserAvatar
                  src={p.avatar_url}
                  name={p.full_name || p.username}
                  className="size-14 text-xl"
                />
              </div>
              <span className="max-w-16 truncate text-xs">{p.username}</span>
            </Link>
            <FollowButton
              targetId={p.id}
              following={followingSet.has(p.id)}
              className="h-6 rounded-full px-2.5 text-[11px] [&_svg]:size-3"
            />
          </div>
        ))}
      </div>

      <div className="mb-5 flex items-center justify-between border-y border-border/20 px-5 py-2">
        <div className="flex gap-1">
          <Button
            variant={mode === "latest" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setMode("latest")}
          >
            For you
          </Button>
          <Button
            variant={mode === "following" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setMode("following")}
          >
            Following
          </Button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Refresh feed"
          onClick={() => void q.refetch()}
        >
          <RefreshCw className={q.isFetching ? "animate-spin" : ""} />
        </Button>
      </div>

      <div className="space-y-5 px-4">
        {q.isPending ? (
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        ) : q.isError ? (
          <p>Couldn’t load your feed. Try refreshing.</p>
        ) : q.data?.length === 0 ? (
          <div className="py-16 text-center">
            <Camera className="mx-auto mb-4 size-10 text-primary" />
            <h2 className="text-xl font-semibold">A fresh start</h2>
            <p className="mb-6 mt-2 text-sm text-muted-foreground">
              Your snaps and friends’ moments will appear here.
            </p>
            <Button asChild>
              <Link to="/create">
                <Plus />
                Share your first snap
              </Link>
            </Button>
          </div>
        ) : (
          q.data?.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </>
  );
}
