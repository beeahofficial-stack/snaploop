import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Camera,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  SquarePen,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PageHeader, useHideBottomNav } from "./AppShell";
import { UserAvatar } from "./UserAvatar";
import { useMe } from "@/hooks/use-me";
import { useFollowingUsers, type ProfileLite } from "@/lib/social";
import {
  formatMessageTime,
  getMessageStatus,
  markConversationDelivered,
  useMessagesRealtime,
  useRecentChats,
  useSendMessage,
  useThreadMessages,
  type ChatMessage,
  type MessageStatus,
} from "@/lib/chat";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<MessageStatus, string> = {
  sending: "Sending…",
  sent: "Sent",
  delivered: "Delivered",
  seen: "Seen",
  failed: "Failed to send",
};

export function ChatScreen() {
  const me = useMe();
  const myId = me.data?.id;
  const following = useFollowingUsers(myId, !!myId);
  const recentChats = useRecentChats(myId);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  useMessagesRealtime(myId, openId);

  // Merge people we follow with any non-followed users who have messaged us
  const people = useMemo(() => {
    const map = new Map<string, ProfileLite>();
    for (const p of recentChats.data?.partnerProfiles ?? []) {
      map.set(p.id, p);
    }
    for (const p of following.data ?? []) {
      map.set(p.id, p);
    }
    const list = Array.from(map.values());
    const latest = recentChats.data?.latestByPartner ?? {};
    list.sort((a, b) => {
      const ta = latest[a.id]?.created_at ? new Date(latest[a.id]!.created_at).getTime() : 0;
      const tb = latest[b.id]?.created_at ? new Date(latest[b.id]!.created_at).getTime() : 0;
      return tb - ta;
    });
    return list;
  }, [following.data, recentChats.data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return people;
    return people.filter(
      (p) => p.username.toLowerCase().includes(q) || (p.full_name ?? "").toLowerCase().includes(q),
    );
  }, [people, query]);

  const open = people.find((p) => p.id === openId);

  if (open && myId) {
    return <ChatThread myId={myId} person={open} onBack={() => setOpenId(null)} />;
  }

  return (
    <>
      <PageHeader
        title={me.data?.username ?? "Chat"}
        right={
          <Button asChild variant="ghost" size="icon" className="rounded-full">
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
                  <UserAvatar src={p.avatar_url} name={p.username} className="size-14 text-xl" />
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

      {recentChats.isError && (
        <p className="mx-4 my-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {recentChats.error instanceof Error
            ? recentChats.error.message
            : "Could not load messages. Check that the messages table exists in Supabase."}
        </p>
      )}

      <ul className="px-2 pb-6">
        {filtered.map((p) => {
          const last = recentChats.data?.latestByPartner[p.id];
          const isUnread = !!last && last.recipient_id === myId && !last.read_at;
          const previewText = last
            ? `${last.sender_id === myId ? "You: " : ""}${last.body} · ${formatMessageTime(last.created_at)}`
            : "Tap to loop in";

          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-[background-color,transform] duration-150 hover:bg-accent/50 active:scale-[0.98] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserAvatar src={p.avatar_url} name={p.username} className="size-14 text-xl" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">
                    {p.full_name || p.username}
                  </span>
                  <span
                    className={cn(
                      "block truncate text-sm",
                      isUnread ? "font-semibold text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {previewText}
                  </span>
                </span>
                {isUnread ? (
                  <span className="size-2.5 rounded-full bg-primary" aria-label="Unread message" />
                ) : (
                  <Camera className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                )}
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
  myId,
  person,
  onBack,
}: {
  myId: string;
  person: ProfileLite;
  onBack: () => void;
}) {
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  const thread = useThreadMessages(myId, person.id);
  const send = useSendMessage(myId, person.id);
  const messages: ChatMessage[] = useMemo(() => thread.data ?? [], [thread.data]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  useEffect(() => {
    const hasUnread = messages.some(
      (m) => m.recipient_id === myId && (!m.delivered_at || !m.read_at),
    );
    if (hasUnread) {
      void markConversationDelivered(myId, person.id, true).then(() =>
        qc.invalidateQueries({ queryKey: ["chat-threads", myId] }),
      );
    }
  }, [messages, myId, person.id, qc]);

  const sendText = (value: string, existingTempId?: string) => {
    const tempId = existingTempId ?? `temp_${crypto.randomUUID()}`;
    send.mutate(
      { body: value, tempId },
      {
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : "Could not send message");
        },
      },
    );
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText("");
    sendText(value);
  };

  useHideBottomNav(true);

  const lastOutgoingIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]?.sender_id === myId) return i;
    }
    return -1;
  })();

  return (
    <div className="flex h-dvh flex-col lg:h-[calc(100dvh-2.5rem)]">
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
          <UserAvatar src={person.avatar_url} name={person.username} className="size-9 text-base" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold leading-tight">
              {person.full_name || person.username}
            </span>
            <span className="block truncate text-xs text-muted-foreground">@{person.username}</span>
          </span>
        </Link>
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-4">
        <div className="flex flex-col items-center pb-6 pt-4 text-center">
          <UserAvatar src={person.avatar_url} name={person.username} className="size-24 text-4xl" />
          <p className="mt-3 text-lg font-bold">{person.full_name || person.username}</p>
          <p className="text-sm text-muted-foreground">@{person.username} · SnapLoop</p>
          <Button asChild variant="secondary" size="sm" className="mt-3 rounded-full px-4">
            <Link to="/profile/$username" params={{ username: person.username }}>
              View profile
            </Link>
          </Button>
        </div>

        {thread.isPending ? (
          <p className="py-6 text-center text-xs text-muted-foreground">Loading messages…</p>
        ) : thread.isError ? (
          <p className="mx-auto max-w-sm rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-center text-xs text-destructive">
            {thread.error instanceof Error ? thread.error.message : "Could not load conversation."}
          </p>
        ) : (
          <ol className="flex flex-col gap-1.5">
            {messages.map((m, i) => {
              const isMine = m.sender_id === myId;
              const status = getMessageStatus(m);
              const showStatus =
                isMine && (i === lastOutgoingIdx || status === "sending" || status === "failed");

              return (
                <li
                  key={m.id}
                  className={cn(
                    "flex animate-in fade-in slide-in-from-bottom-2 flex-col duration-200",
                    isMine ? "items-end" : "items-start",
                  )}
                >
                  <span
                    className={cn(
                      "max-w-[78%] rounded-3xl px-4 py-2 text-sm shadow-sm wrap-break-word",
                      isMine
                        ? "rounded-br-md bg-primary text-primary-foreground"
                        : "rounded-bl-md bg-muted text-foreground",
                      status === "failed" && "opacity-75",
                    )}
                  >
                    {m.body}
                  </span>
                  {showStatus && (
                    <div className="mt-1 flex items-center gap-1.5 pr-1 text-[10px] text-muted-foreground">
                      <span>
                        {status === "sending"
                          ? STATUS_LABEL.sending
                          : status === "failed"
                            ? m.errorMessage || STATUS_LABEL.failed
                            : `${formatMessageTime(m.created_at)} · ${STATUS_LABEL[status]}`}
                      </span>
                      {status === "failed" && (
                        <button
                          type="button"
                          onClick={() => sendText(m.body, m.id)}
                          className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline"
                        >
                          <RotateCcw className="size-2.5" />
                          Retry
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={submit}
        className="border-t border-border/20 bg-background px-3 pb-[calc(env(safe-area-inset-bottom)+0.625rem)] pt-2 lg:pb-2"
      >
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
              className={cn("flex shrink-0 items-center gap-3 pr-1 text-foreground/70")}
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
