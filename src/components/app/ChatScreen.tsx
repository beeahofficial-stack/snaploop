import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Camera,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Search,
  Send,
  SquarePen,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "./AppShell";
import { UserAvatar } from "./UserAvatar";
import { useMe } from "@/hooks/use-me";
import { useFollowingUsers, type ProfileLite } from "@/lib/social";
import { cn } from "@/lib/utils";

type LocalMessage = { id: number; text: string; at: string };

function timeNow() {
  return new Date().toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ChatScreen() {
  const me = useMe();
  const following = useFollowingUsers(me.data?.id, !!me.data);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  // UI-only drafts: messages live on this screen until messaging is switched on.
  const [threads, setThreads] = useState<Record<string, LocalMessage[]>>({});

  const people = useMemo(() => following.data ?? [], [following.data]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return people;
    return people.filter(
      (p) =>
        p.username.toLowerCase().includes(q) ||
        (p.full_name ?? "").toLowerCase().includes(q),
    );
  }, [people, query]);

  const open = people.find((p) => p.id === openId);

  if (open) {
    return (
      <ChatThread
        person={open}
        messages={threads[open.id] ?? []}
        onBack={() => setOpenId(null)}
        onSend={(text) =>
          setThreads((prev) => ({
            ...prev,
            [open.id]: [
              ...(prev[open.id] ?? []),
              { id: Date.now(), text, at: timeNow() },
            ],
          }))
        }
      />
    );
  }

  return (
    <>
      <PageHeader
        title={me.data?.username ?? "Chat"}
        right={
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="rounded-full"
          >
            <Link to="/search" aria-label="New message" title="New message">
              <SquarePen />
            </Link>
          </Button>
        }
      />

      <div className="px-4 pt-2">
        <label className="flex h-10 items-center gap-2 rounded-full bg-muted px-4 text-muted-foreground transition-shadow focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-4 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            aria-label="Search chats"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden"
          />
        </label>
      </div>

      {people.length > 0 && (
        <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 pb-2 pt-4">
          {people.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setOpenId(p.id)}
              className="group flex w-16 shrink-0 flex-col items-center gap-1.5 focus-visible:outline-hidden"
            >
              <span className="rounded-full bg-linear-to-tr from-primary to-secondary p-[2.5px] transition-transform duration-200 ease-out group-hover:scale-105 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-ring">
                <span className="block rounded-full bg-background p-[2px]">
                  <UserAvatar
                    src={p.avatar_url}
                    name={p.username}
                    className="size-14 text-xl"
                  />
                </span>
              </span>
              <span className="w-full truncate text-center text-[11px] font-medium text-foreground/80">
                {p.username}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between px-4 pb-1 pt-3">
        <h2 className="text-base font-bold">Messages</h2>
        <span className="text-sm font-semibold text-primary">Requests</span>
      </div>

      <ul className="px-2 pb-6">
        {filtered.map((p) => {
          const last = threads[p.id]?.at(-1);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-[background-color,transform] duration-150 hover:bg-accent/50 active:scale-[0.98] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserAvatar
                  src={p.avatar_url}
                  name={p.username}
                  className="size-14 text-xl"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">
                    {p.full_name || p.username}
                  </span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {last ? `You: ${last.text} · ${last.at}` : "Tap to loop in"}
                  </span>
                </span>
                <Camera
                  className="size-5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              </button>
            </li>
          );
        })}
      </ul>

      {following.isSuccess && filtered.length === 0 && (
        <div className="px-8 py-16 text-center">
          <span className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full border-2 border-foreground/70">
            <MessageCircle className="size-9" strokeWidth={1.6} />
          </span>
          <p className="text-lg font-bold">
            {people.length === 0 ? "Your loops" : "No chats found"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {people.length === 0
              ? "Follow friends on SnapLoop to start chatting with them here."
              : "Try a different name."}
          </p>
          {people.length === 0 && (
            <Button asChild className="mt-5 rounded-full px-6">
              <Link to="/search">Find friends</Link>
            </Button>
          )}
        </div>
      )}
    </>
  );
}

function ChatThread({
  person,
  messages,
  onBack,
  onSend,
}: {
  person: ProfileLite;
  messages: LocalMessage[];
  onBack: () => void;
  onSend: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    onSend(value);
    setText("");
  };

  return (
    <div className="flex h-[calc(100dvh-5.5rem)] flex-col lg:h-[calc(100dvh-2.5rem)]">
      <header className="sticky top-0 z-30 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 border-b border-border/20 bg-background/95 px-2 py-2 backdrop-blur">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label="Back to chats"
          onClick={onBack}
        >
          <ArrowLeft />
        </Button>
        <Link
          to="/profile/$username"
          params={{ username: person.username }}
          className="flex min-w-0 items-center gap-2.5 rounded-xl py-0.5 pr-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <UserAvatar
            src={person.avatar_url}
            name={person.username}
            className="size-9 text-base"
          />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold leading-tight">
              {person.full_name || person.username}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              @{person.username}
            </span>
          </span>
        </Link>
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-4">
        <div className="flex flex-col items-center pb-6 pt-4 text-center">
          <UserAvatar
            src={person.avatar_url}
            name={person.username}
            className="size-24 text-4xl"
          />
          <p className="mt-3 text-lg font-bold">
            {person.full_name || person.username}
          </p>
          <p className="text-sm text-muted-foreground">
            @{person.username} · SnapLoop
          </p>
          <Button
            asChild
            variant="secondary"
            size="sm"
            className="mt-3 rounded-full px-4"
          >
            <Link to="/profile/$username" params={{ username: person.username }}>
              View profile
            </Link>
          </Button>
        </div>

        <ol className="flex flex-col gap-1.5">
          {messages.map((m, i) => (
            <li
              key={m.id}
              className="flex animate-in fade-in slide-in-from-bottom-2 flex-col items-end duration-200"
            >
              <span className="max-w-[78%] rounded-3xl rounded-br-md bg-primary px-4 py-2 text-sm text-primary-foreground shadow-sm wrap-break-word">
                {m.text}
              </span>
              {i === messages.length - 1 && (
                <span className="mt-1 pr-1 text-[10px] text-muted-foreground">
                  {m.at} · Not delivered yet
                </span>
              )}
            </li>
          ))}
        </ol>
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="px-3 pb-2 pt-1">
        <div className="flex items-center gap-2 rounded-full border border-border/30 bg-card py-1.5 pl-1.5 pr-2 shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-ring">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Camera className="size-[18px]" aria-hidden />
          </span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Message…"
            aria-label={`Message ${person.username}`}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted-foreground focus-visible:outline-hidden"
          />
          {text.trim() ? (
            <button
              type="submit"
              aria-label="Send"
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-primary transition-transform duration-150 hover:scale-110 active:scale-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Send className="size-5" />
            </button>
          ) : (
            <span
              className={cn(
                "flex shrink-0 items-center gap-3 pr-1 text-foreground/70",
              )}
              aria-hidden
            >
              <ImageIcon className="size-5" />
              <Heart className="size-5" />
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
