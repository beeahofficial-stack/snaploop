import { Link, useRouterState } from "@tanstack/react-router";
import { Gamepad2, Home, Plus, Search, UserCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/feed", label: "Home", icon: Home },
  { to: "/games", label: "Game", icon: Gamepad2 },
  { to: "/create", label: "Upload", icon: Plus, primary: true },
  { to: "/search", label: "Search", icon: Search },
  { to: "/me", label: "Profile", icon: UserCircle2 },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (to: string) =>
    path === to || path.startsWith(to + "/") || (to === "/me" && path.startsWith("/profile"));

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto min-h-screen w-full max-w-xl pb-28 sm:max-w-2xl sm:border-x sm:border-border/40 lg:ml-64 lg:mr-auto lg:max-w-3xl lg:pb-10 xl:mx-auto">
        {children}
      </div>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:inset-x-auto lg:left-0 lg:top-0 lg:w-60 lg:border-r lg:border-t-0 lg:pb-0"
      >
        <Link to="/feed" className="hidden items-center gap-3 px-6 py-8 lg:flex">
          <img
            src="/snaploop-logo.png"
            alt="SnapLoop"
            className="size-12 rounded-full object-cover"
          />
          <span className="text-2xl font-bold">SnapLoop</span>
        </Link>
        <ul className="mx-auto grid max-w-xl grid-cols-5 items-end px-2 pb-3 pt-2 lg:flex lg:max-w-none lg:flex-col lg:items-stretch lg:gap-2 lg:px-4">
          {NAV.map((item) => {
            const active = isActive(item.to);
            const Icon = item.icon;
            return (
              <li key={item.to} className="flex justify-center lg:justify-start">
                <Link
                  to={item.to}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-2xl px-2 py-1 text-xs font-medium lg:w-full lg:flex-row lg:gap-4 lg:px-4 lg:py-3 lg:text-base hover:bg-accent/60 text-foreground/80 transition-colors",
                    active && !("primary" in item) && "bg-deep text-deep-foreground",
                  )}
                >
                  {"primary" in item ? (
                    <span className="-mt-6 lg:mt-0 lg:size-9 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background">
                      <Icon className="size-7" strokeWidth={2.5} />
                    </span>
                  ) : (
                    <Icon
                      className="size-6"
                      fill={active ? "currentColor" : "none"}
                      fillOpacity={0.25}
                    />
                  )}
                  <span className={cn(active && "font-bold")}>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export function PageHeader({
  title,
  left,
  right,
}: {
  title: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-2 bg-background/95 px-4 py-4 backdrop-blur">
      <div className="flex justify-start">{left}</div>
      <h1 className="truncate text-center text-3xl font-bold tracking-tight text-foreground">
        {title}
      </h1>
      <div className="flex min-w-12 justify-end gap-2">{right}</div>
    </header>
  );
}
