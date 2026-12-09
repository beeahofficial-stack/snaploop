import { useEffect, useState } from "react";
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
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [url]);

  const initial = (name ?? "?").trim().charAt(0).toUpperCase() || "?";
  const showImage = !!url && !broken;

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-bold text-primary-foreground ring-1 ring-border/20",
        className ?? "size-11 text-lg",
      )}
    >
      {showImage ? (
        <img
          src={url}
          alt=""
          width={96}
          height={96}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="block size-full object-cover filter-none"
        />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}
