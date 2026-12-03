import { useMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export function UserAvatar({
  src,
  name,
  className,
}: {
  src: string | null | undefined;
  name: string | null | undefined;
  className?: string;
}) {
  const url = useMediaUrl(src);
  const initial = (name ?? "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-bold text-primary-foreground",
        className ?? "size-11 text-lg",
      )}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : <span>{initial}</span>}
    </div>
  );
}
