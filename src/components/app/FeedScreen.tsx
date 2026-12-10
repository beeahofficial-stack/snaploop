import { Link } from "@tanstack/react-router";
import { Bell, Camera, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader, useHeaderHidden } from "./AppShell";
import { UserAvatar } from "./UserAvatar";
import { PostCard } from "./PostCard";
import { FollowButton } from "./FollowButton";
import { InstallAppButton } from "./InstallApp";
import { useMe } from "@/hooks/use-me";
import {
  useFeed,
  useFollowingIds,
  useSuggestedPeople,
  useUnreadCount,
} from "@/lib/social";
import { cn } from "@/lib/utils";

export function FeedScreen() {
  const [mode, setMode] = useState<"latest" | "following">("latest");
  const me = useMe();
  const q = useFeed(mode);
  const people = useSuggestedPeople();
  const followingIds = useFollowingIds();
  const followingSet = new Set(followingIds.data ?? []);
  const unread = useUnreadCount();
  const headerHidden = useHeaderHidden();

  return (
    <>
      <PageHeader
        title="SnapLoop"
        hideOnScroll
        left={
          <Button asChild variant="ghost" size="icon">
            <Link to="/create" aria-label="Upload" title="Upload">
              <Plus />
            </Link>
          </Button>
        }
        right={
          <div className="flex items-center gap-1.5">
            <InstallAppButton variant="header" className="lg:hidden" />
            <Button asChild variant="ghost" size="icon">
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative"
              >
                <Bell />
                {(unread.data ?? 0) > 0 && (
                  <span className="absolute right-1 top-1 size-2 rounded-full bg-primary" />
                )}
              </Link>
            </Button>
          </div>
        }
      />

      <div className="no-scrollbar flex items-start gap-4 overflow-x-auto px-4 pb-3 pt-1.5">
        <Link
          to="/create"
          className="flex shrink-0 flex-col items-center gap-1"
        >
          <div className="relative rounded-full border-2 border-dashed border-primary p-1">
            <UserAvatar
              src={me.data?.avatar_url}
              name={me.data?.full_name}
              className="size-13 text-lg sm:size-14 sm:text-xl"
            />
            <span className="absolute -bottom-1 -right-1 rounded-full bg-secondary p-1">
              <Plus className="size-3.5" />
            </span>
          </div>
          <span className="text-xs">You</span>
        </Link>

        {people.data?.slice(0, 6).map((p) => (
          <div key={p.id} className="flex shrink-0 flex-col items-center gap-1">
            <Link
              to="/profile/$username"
              params={{ username: p.username }}
              className="flex flex-col items-center gap-1"
            >
              <div className="rounded-full border-2 border-border p-1">
                <UserAvatar
                  src={p.avatar_url}
                  name={p.full_name || p.username}
                  className="size-13 text-lg sm:size-14 sm:text-xl"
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

      <div
        className={cn(
          "sticky z-20 mb-3 flex items-center justify-between border-y border-border/20 bg-background/95 px-4 py-1.5 backdrop-blur transition-[top] duration-200 ease-out lg:top-12",
          headerHidden ? "top-0" : "top-10 sm:top-12",
        )}
      >
        <div className="flex gap-1">
          <Button
            variant={mode === "latest" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 rounded-lg px-3 text-xs sm:text-sm"
            onClick={() => setMode("latest")}
          >
            For you
          </Button>
          <Button
            variant={mode === "following" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 rounded-lg px-3 text-xs sm:text-sm"
            onClick={() => setMode("following")}
          >
            Following
          </Button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Refresh feed"
          onClick={() => void q.refetch()}
        >
          <RefreshCw className={cn("size-4", q.isFetching && "animate-spin")} />
        </Button>
      </div>

      <div className="space-y-4 px-4 pb-2">
        {q.isPending ? (
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        ) : q.isError ? (
          <p>Couldn’t load your feed. Try refreshing.</p>
        ) : q.data?.length === 0 ? (
          <div className="py-14 text-center">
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
