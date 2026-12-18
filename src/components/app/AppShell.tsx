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
import { useMe } from "@/hooks/use-me";
import { hasUnreadChat, useRecentChats } from "@/lib/chat";

const NAV = [
  { to: "/feed", label: "Home", icon: Home },
  { to: "/games", label: "Game", icon: Gamepad2 },
  { to: "/chat", label: "Chat", icon: MessageCircle },
  { to: "/search", label: "Search", icon: Search },
  { to: "/me", label: "Profile", icon: UserCircle2 },
] as const;

const HeaderScrollContext = createContext(false);

export function useHeaderHidden() {
  return useContext(HeaderScrollContext);
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("wordmark", className)}>
      Snap<span className="wordmark-loop">Loop</span>
    </span>
  );
}

const NavHiddenContext = createContext<(hidden: boolean) => void>(() => {});

/** Hides the bottom menu while a full-screen view (an open chat) is showing. */
export function useHideBottomNav(hidden: boolean) {
  const setHidden = useContext(NavHiddenContext);
  useEffect(() => {
    setHidden(hidden);
    return () => setHidden(false);
  }, [hidden, setHidden]);
}

export function AppShell({ children }: { children: ReactNode }) {
  const [navHidden, setNavHidden] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [headerHidden, setHeaderHidden] = useState(false);
  const me = useMe();
  const myId = me.data?.id;
  const chats = useRecentChats(myId, 30_000);
  const unreadChats = hasUnreadChat(chats.data?.latestByPartner, myId);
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
      <NavHiddenContext.Provider value={setNavHidden}>
      <div className="min-h-screen bg-background">
        <div className={cn("mx-auto min-h-screen w-full max-w-xl sm:max-w-2xl", navHidden ? "pb-0" : "pb-24", " sm:border-x sm:border-border/40 lg:ml-64 lg:mr-auto lg:max-w-3xl lg:pb-10 xl:mx-auto")}>
          {children}
        </div>
        <nav
          aria-label="Main"
          className={cn(navHidden && "hidden lg:flex", "pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.625rem)] lg:pointer-events-auto lg:inset-x-auto lg:left-0 lg:top-0 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-border/60 lg:bg-card/95 lg:px-0 lg:pb-0 lg:backdrop-blur")}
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
            <Wordmark className="text-3xl" />
          </Link>
          <ul className="pointer-events-auto mx-auto grid h-16 max-w-md grid-cols-5 items-center rounded-full border border-border/25 bg-card/85 px-2 shadow-[0_12px_32px_-12px_color-mix(in_oklab,var(--foreground)_55%,transparent)] backdrop-blur-xl lg:flex lg:h-auto lg:max-w-none lg:flex-col lg:items-stretch lg:gap-2 lg:rounded-none lg:border-0 lg:bg-transparent lg:px-4 lg:py-0 lg:shadow-none lg:backdrop-blur-none">
            {NAV.map((item) => {
              const active = isActive(item.to);
              const Icon = item.icon;
              return (
                <li
                  key={item.label}
                  className="flex justify-center lg:justify-start"
                >
                  <Link
                    to={item.to}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex flex-col items-center gap-1 rounded-2xl px-1 py-1 text-[10px] font-medium leading-none text-foreground/60 transition-[color,background-color,transform] duration-200 ease-out active:scale-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring lg:w-full lg:flex-row lg:gap-4 lg:px-4 lg:py-3 lg:text-base lg:text-foreground/80 lg:hover:bg-accent/60 lg:active:scale-[0.98]",
                      active &&
                        "text-foreground lg:bg-deep lg:text-deep-foreground lg:hover:bg-deep",
                    )}
                  >
                    <span
                      className={cn(
                        "relative flex h-8 w-14 items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:bg-accent/60 lg:h-auto lg:w-auto lg:group-hover:bg-transparent",
                        active &&
                          "-translate-y-0.5 scale-110 bg-primary text-primary-foreground shadow-md group-hover:bg-primary lg:translate-y-0 lg:scale-100 lg:bg-transparent lg:text-inherit lg:shadow-none",
                      )}
                    >
                      <Icon
                        className="size-5 lg:size-6"
                        strokeWidth={active ? 2.4 : 1.9}
                        fill={active ? "currentColor" : "none"}
                        fillOpacity={0.2}
                      />
                      {item.to === "/chat" && unreadChats && (
                        <span
                          data-testid="chat-unread-dot"
                          aria-label="New messages"
                          className="absolute right-2.5 top-0.5 size-2.5 rounded-full bg-destructive ring-2 ring-card lg:-right-1 lg:-top-1"
                        />
                      )}
                    </span>
                    <span className={cn(active && "font-bold")}>
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="hidden px-4 pb-6 lg:mt-auto lg:block">
            <InstallAppButton variant="sidebar" />
          </div>
        </nav>
      </div>
      </NavHiddenContext.Provider>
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
      <h1 className="truncate text-center text-lg font-bold tracking-tight text-foreground sm:text-2xl [&_.wordmark]:text-2xl sm:[&_.wordmark]:text-3xl">
        {title}
      </h1>
      <div className="flex justify-end gap-1.5 [&_a]:size-7 [&_button:not([data-install-pill])]:size-7 [&_button:not([data-install-pill])_svg]:size-[18px] [&_a_svg]:size-[18px]">
        {right}
      </div>
    </header>
  );
}
