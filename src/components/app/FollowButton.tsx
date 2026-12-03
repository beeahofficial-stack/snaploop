import { Check, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useToggleFollow } from "@/lib/social";
import { cn } from "@/lib/utils";

/** Shared Follow / Following toggle button with explicit unfollow support. */
export function FollowButton({
  targetId,
  following,
  labelWhenFollowing = "Following",
  size = "sm",
  className,
}: {
  targetId: string;
  following: boolean;
  labelWhenFollowing?: "Following" | "Unfollow";
  size?: "sm" | "default";
  className?: string;
}) {
  const follow = useToggleFollow();

  return (
    <Button
      type="button"
      size={size}
      variant={following ? "outline" : "default"}
      disabled={follow.isPending}
      className={cn(
        "rounded-xl font-medium",
        following &&
          "border-border/80 bg-card/70 hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive",
        className,
      )}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        follow.mutate(
          { targetId, following },
          {
            onError: (err) => {
              toast.error(err instanceof Error ? err.message : "Could not update follow");
            },
          },
        );
      }}
    >
      {following ? (
        <>
          {labelWhenFollowing === "Following" && <Check className="size-4" />}
          {labelWhenFollowing}
        </>
      ) : (
        <>
          <UserPlus className="size-4" />
          Follow
        </>
      )}
    </Button>
  );
}
