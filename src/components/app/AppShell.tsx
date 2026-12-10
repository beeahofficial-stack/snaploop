import { Link, useRouterState } from "@tanstack/react-router";
import {
  Gamepad2,
  Home,
  MessageCircle,
  Search,
  UserCircle2,
} from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { InstallAppButton } from "./InstallApp";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const NAV = [
  { to: "/feed", label: "Home", icon: Home },
  { to: "/games", label: "Game", icon: Gamepad2 },
  { to: null, label: "Chat", icon: MessageCircle },
  { to: "/search", label: "Search", icon: Search },
  { to: "/me", label: "Profile", icon: UserCircle2 },
] as const;

const HeaderScrollContext = createContext(false);

export function useHeaderHidden() {
  return useContext(HeaderScrollContext);
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [headerHidden, setHeaderHidden] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const lastY = useRef(0);
  const dirDelta = useRef(0);

  const isActive = (to: string) =>
    path === to ||
    path.startsWith(to + "/") ||
    (to === "/me" && path.startsWith("/profile"));

  useEffect(() => {
    setHeaderHidden(false);
    lastY.current =
      typeof window !== "undefined" ? Math.max(0, window.scrollY) : 0;
    dirDelta.current = 0;
  }, [path]);

  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const step = y - lastY.current;
      if (step === 0) return;

      if (y <= 8) {
        setHeaderHidden(false);
        dirDelta.current = 0;
      } else {
        // Accumulate consecutive steps in the same scroll direction so smooth 1-2px ticks still trigger
        dirDelta.current =
          step * dirDelta.current >= 0 ? dirDelta.current + step : step;
        if (dirDelta.current > 6 && y > 16) {
          setHeaderHidden(true);
          dirDelta.current = 0;
        } else if (dirDelta.current < -6) {
          setHeaderHidden(false);
          dirDelta.current = 0;
        }
      }
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <HeaderScrollContext.Provider value={headerHidden}>
      <div className="min-h-screen bg-background">
        <div className="mx-auto min-h-screen w-full max-w-xl pb-16 sm:max-w-2xl sm:border-x sm:border-border/40 lg:ml-64 lg:mr-auto lg:max-w-3xl lg:pb-10 xl:mx-auto">
          {children}
        </div>
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:inset-x-auto lg:left-0 lg:top-0 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-t-0 lg:pb-0"
        >
          <Link
            to="/feed"
            className="hidden items-center gap-3 px-6 py-8 lg:flex"
          >
            <img
              src="/snaploop-logo.png"
              alt="SnapLoop"
              className="size-12 rounded-full object-cover"
            />
            <span className="text-2xl font-bold">SnapLoop</span>
          </Link>
          <ul className="mx-auto grid h-12 max-w-xl grid-cols-5 items-center px-1 lg:flex lg:h-auto lg:max-w-none lg:flex-col lg:items-stretch lg:gap-2 lg:px-4 lg:py-0">
            {NAV.map((item) => {
              const active = item.to !== null && isActive(item.to);
              const Icon = item.icon;
              const className = cn(
                "flex flex-col items-center gap-0.5 rounded-xl px-2 py-0.5 text-[10px] font-medium leading-none text-foreground/75 transition-colors hover:bg-accent/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring lg:w-full lg:flex-row lg:gap-4 lg:rounded-2xl lg:px-4 lg:py-3 lg:text-base lg:text-foreground/80",
                active && "text-foreground lg:bg-deep lg:text-deep-foreground",
              );
              const content = (
                <>
                  <Icon
                    className="size-[18px] lg:size-6"
                    strokeWidth={active ? 2.4 : 1.9}
                    fill={active ? "currentColor" : "none"}
                    fillOpacity={0.2}
                  />
                  <span className={cn(active && "font-bold")}>
                    {item.label}
                  </span>
                </>
              );
              return (
                <li
                  key={item.label}
                  className="flex justify-center lg:justify-start"
                >
                  {item.to === null ? (
                    <button
                      type="button"
                      className={className}
                      aria-haspopup="dialog"
                      onClick={() => setChatOpen(true)}
                    >
                      {content}
                    </button>
                  ) : (
                    <Link to={item.to} className={className}>
                      {content}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="hidden px-4 pb-6 lg:mt-auto lg:block">
            <InstallAppButton variant="sidebar" />
          </div>
        </nav>
        <Dialog open={chatOpen} onOpenChange={setChatOpen}>
          <DialogContent className="max-w-[calc(100%-2rem)] rounded-2xl sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Chat is coming soon</DialogTitle>
              <DialogDescription>
                Messaging isn't available yet. You'll be able to chat here once
                it's added.
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>
    </HeaderScrollContext.Provider>
  );
}

export function PageHeader({
  title,
  left,
  right,
  hideOnScroll = false,
}: {
  title: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
  hideOnScroll?: boolean;
}) {
  const headerHidden = useHeaderHidden();
  const hidden = hideOnScroll && headerHidden;

  return (
    <header
      className={cn(
        "sticky top-0 z-30 grid h-10 grid-cols-[1fr_auto_1fr] items-center gap-2 bg-background/95 px-3 backdrop-blur transition-[transform,opacity] duration-200 ease-out sm:h-12 sm:px-4",
        hidden &&
          "-translate-y-full opacity-0 pointer-events-none lg:pointer-events-auto lg:translate-y-0 lg:opacity-100",
      )}
    >
      <div className="flex justify-start [&_a]:size-7 [&_button:not([data-install-pill])]:size-7 [&_button:not([data-install-pill])_svg]:size-[18px] [&_a_svg]:size-[18px]">
        {left}
      </div>
      <h1 className="truncate text-center text-lg font-bold tracking-tight text-foreground sm:text-2xl">
        {title}
      </h1>
      <div className="flex justify-end gap-1.5 [&_a]:size-7 [&_button:not([data-install-pill])]:size-7 [&_button:not([data-install-pill])_svg]:size-[18px] [&_a_svg]:size-[18px]">
        {right}
      </div>
    </header>
  );
}
