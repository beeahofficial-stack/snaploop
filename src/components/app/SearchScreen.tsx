import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search, Users, Gamepad2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader, Wordmark } from "./AppShell";
import { UserAvatar } from "./UserAvatar";
import { FollowButton } from "./FollowButton";
import { useMe } from "@/hooks/use-me";
import { HIDDEN_USERNAMES, useFollowingIds, withoutHiddenProfiles } from "@/lib/social";
import { ALL_GAMES } from "@/games/catalog";

export function SearchScreen() {
  const [text, setText] = useState("");
  const [peek, setPeek] = useState(false);
  const [tab, setTab] = useState<"people" | "games">("people");
  const me = useMe();
  const followingIds = useFollowingIds();
  const followingSet = new Set(followingIds.data ?? []);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const on = () => {
      setPeek(true);
      if (t) clearTimeout(t);
      t = setTimeout(() => setPeek(false), 900);
    };
    window.addEventListener("scroll", on, { passive: true });
    const first = setTimeout(() => {
      setPeek(true);
      t = setTimeout(() => setPeek(false), 1400);
    }, 300);
    return () => {
      window.removeEventListener("scroll", on);
      clearTimeout(first);
      if (t) clearTimeout(t);
    };
  }, []);

  const q = useQuery({
    queryKey: ["search", text],
    queryFn: async () => {
      let query = supabase.from("profiles").select("id,username,full_name,avatar_url")
        .not("username", "in", `(${HIDDEN_USERNAMES.join(",")})`)
        .limit(30);
      if (text.trim()) query = query.ilike("username", `%${text.replace(/[%_]/g, "")}%`);
      const { data, error } = await query;
      if (error) throw error;
      return withoutHiddenProfiles(data);
    },
  });

  return (
    <>
      <PageHeader title={<Wordmark />} hideOnScroll />
      <div className="px-4 sm:px-6">
        <div className="relative mx-auto mt-12 max-w-xl">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-11 left-1/2 z-0 h-12 w-16 -translate-x-1/2 overflow-hidden"
          >
            <div
              className={`sloth-face absolute inset-x-1 top-1 h-12 rounded-t-full transition-transform duration-500 ${
                peek || text ? "translate-y-0" : "translate-y-[85%]"
              }`}
              style={{
                backgroundImage: "url(/snaploop-logo.png)",
                backgroundSize: "240px 240px",
                backgroundPosition: "-40px -74px",
              }}
            />
          </div>
          <div className="relative z-10">
            <Search className="absolute left-3 top-3.5 size-5 text-muted-foreground" />
            <Input
              aria-label="Search games, friends"
              placeholder="Search games, friends"
              className="h-12 rounded-2xl border-2 border-primary/60 bg-card pl-11 shadow-sm focus-visible:border-primary"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {text ? "Sloth is looking… 🔎" : "Hang tight, what are we finding today? 🌿"}
          </p>
        </div>

        <div className="mx-auto max-w-xl">
          <div className="my-5 flex gap-2">
            <Button
              variant={tab === "people" ? "secondary" : "ghost"}
              onClick={() => setTab("people")}
            >
              <Users />
              Friends
            </Button>
            <Button
              variant={tab === "games" ? "secondary" : "ghost"}
              onClick={() => setTab("games")}
            >
              <Gamepad2 />
              Games
            </Button>
          </div>

          {tab === "people" ? (
            <div className="space-y-1">
              {q.data?.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 border-b border-border/20 py-3"
                >
                  <Link
                    to="/profile/$username"
                    params={{ username: p.username }}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <UserAvatar
                      src={p.avatar_url}
                      name={p.full_name || p.username}
                      className="size-11 text-base"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{p.full_name || p.username}</p>
                      <p className="truncate text-sm text-muted-foreground">@{p.username}</p>
                    </div>
                  </Link>
                  {me.data?.id !== p.id && (
                    <FollowButton targetId={p.id} following={followingSet.has(p.id)} />
                  )}
                </div>
              ))}
              {q.data?.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">No friends found.</p>
              )}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {ALL_GAMES.filter((g) => g.name.toLowerCase().includes(text.toLowerCase())).map((g) => (
                <Link
                  key={g.id}
                  to="/games/$gameId"
                  params={{ gameId: g.id }}
                  className="flex items-center gap-3 rounded-xl border border-border/50 p-4"
                >
                  <span className="text-3xl">{g.emoji}</span>
                  <div>
                    <h2 className="font-semibold">{g.name}</h2>
                    <p className="text-xs text-muted-foreground">{g.category}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
