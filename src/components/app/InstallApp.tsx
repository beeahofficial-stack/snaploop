import { useState } from "react";
import { Download, PlusSquare, Share, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { triggerNativeInstallPrompt, usePwaInstall } from "@/hooks/use-pwa-install";
import { cn } from "@/lib/utils";

/**
 * Clean, non-intrusive PWA install trigger styled in SnapLoop's warm cream & soft green palette.
 * Hidden automatically when running in standalone/installed mode or when unsupported.
 */
export function InstallAppButton({
  variant = "pill",
  className,
}: {
  variant?: "pill" | "card" | "sidebar" | "header";
  className?: string;
}) {
  const { canInstall, hasNativePrompt, isIos } = usePwaInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!canInstall) return null;

  async function handleClick() {
    if (hasNativePrompt) {
      setBusy(true);
      try {
        const outcome = await triggerNativeInstallPrompt();
        if (outcome === "accepted") {
          toast.success("SnapLoop is installing to your device!");
        }
      } catch {
        if (isIos) setIosGuideOpen(true);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (isIos) {
      setIosGuideOpen(true);
    }
  }

  return (
    <>
      {variant === "card" ? (
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-[#f5f1da] p-3.5 text-foreground shadow-xs dark:border-border/50 dark:bg-card",
            className,
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Smartphone className="size-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">Install SnapLoop</p>
              <p className="truncate text-xs text-muted-foreground">
                Add to your home screen for quick cozy access
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => void handleClick()}
            className="shrink-0 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Download className="size-3.5" />
            {busy ? "Opening…" : "Install App"}
          </Button>
        </div>
      ) : variant === "sidebar" ? (
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void handleClick()}
          className={cn(
            "w-full justify-start gap-3 rounded-2xl border-primary/30 bg-[#f5f1da] px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary/60 dark:bg-card",
            className,
          )}
        >
          <Download className="size-4 text-primary" />
          <span>{busy ? "Installing…" : "Install App"}</span>
        </Button>
      ) : variant === "header" ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          data-install-pill=""
          disabled={busy}
          onClick={() => void handleClick()}
          className={cn(
            "h-7 gap-1 rounded-full border-primary/35 bg-[#f5f1da] px-2.5 text-[11px] font-semibold text-foreground hover:bg-secondary/60 dark:bg-card",
            className,
          )}
        >
          <Download className="size-3.5 text-primary" />
          <span>{busy ? "Installing…" : "Install"}</span>
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => void handleClick()}
          className={cn(
            "gap-1.5 rounded-xl border-primary/35 bg-[#f5f1da] text-foreground hover:bg-secondary/60 dark:bg-card",
            className,
          )}
        >
          <Download className="size-3.5 text-primary" />
          <span>{busy ? "Installing…" : "Install App"}</span>
        </Button>
      )}

      <Dialog open={iosGuideOpen} onOpenChange={setIosGuideOpen}>
        <DialogContent className="max-w-sm rounded-3xl border-border/50 bg-[#f5f1da] text-foreground dark:bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <img src="/snaploop-logo.png" alt="" className="size-7 rounded-full object-cover" />
              Install SnapLoop
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Add SnapLoop to your iPhone or iPad home screen in Safari:
          </p>
          <ol className="space-y-3 py-1 text-sm">
            <li className="flex items-center gap-3 rounded-xl border border-border/30 bg-card/70 px-3 py-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Share className="size-4" />
              </span>
              <span>
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
              </span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-border/30 bg-card/70 px-3 py-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <PlusSquare className="size-4" />
              </span>
              <span>
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </span>
            </li>
            <li className="flex items-center gap-3 rounded-xl border border-border/30 bg-card/70 px-3 py-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                3
              </span>
              <span>
                3. Tap <strong>Add</strong> in the top-right corner.
              </span>
            </li>
          </ol>
          <Button
            type="button"
            onClick={() => setIosGuideOpen(false)}
            className="w-full rounded-xl"
          >
            Got it
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
