import { useMediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export function MediaImage({ path, alt, className }: { path: string; alt: string; className?: string }) {
  const url = useMediaUrl(path);
  if (!url) return <div className={cn("animate-pulse bg-muted", className)} />;
  return <img src={url} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
}
