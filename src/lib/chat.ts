import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { ProfileLite } from "@/lib/social";

export type MessageStatus = "sending" | "sent" | "delivered" | "seen" | "failed";

export interface MessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  delivered_at: string | null;
  read_at: string | null;
  created_at: string;
}

export interface ChatMessage extends MessageRow {
  clientStatus?: "sending" | "failed";
  errorMessage?: string;
}

type QueryRes<T> = Promise<{ data: T | null; error: PostgrestError | null }>;

interface MessagesTableApi {
  select: (cols: string) => {
    or: (filter: string) => {
      order: (
        col: string,
        opts: { ascending: boolean },
      ) => {
        limit: (n: number) => QueryRes<MessageRow[]>;
      };
    };
  };
  insert: (values: { sender_id: string; recipient_id: string; body: string }) => {
    select: (cols: string) => {
      single: () => QueryRes<MessageRow>;
    };
  };
  update: (values: { delivered_at?: string; read_at?: string }) => {
    eq: (
      col: string,
      val: string,
    ) => {
      eq: (col: string, val: string) => { is: (col: string, val: null) => QueryRes<null> };
      is: (col: string, val: null) => QueryRes<null>;
    };
  };
}

// Local typed facade over supabase.from("messages") until Lovable regenerates src/integrations/supabase/types.ts
function messagesTable(): MessagesTableApi {
  return (supabase as unknown as { from: (table: string) => MessagesTableApi }).from("messages");
}

export function getMessageStatus(msg: ChatMessage): MessageStatus {
  if (msg.clientStatus === "sending") return "sending";
  if (msg.clientStatus === "failed") return "failed";
  if (msg.read_at) return "seen";
  if (msg.delivered_at) return "delivered";
  return "sent";
}

export function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function upsertOrderedMessage(
  list: ChatMessage[] | undefined,
  incoming: MessageRow,
): ChatMessage[] {
  const current = list ?? [];
  const existingIdx = current.findIndex((m) => m.id === incoming.id);
  if (existingIdx >= 0) {
    return current.map((m, i) => (i === existingIdx ? incoming : m));
  }
  const next = [...current, incoming];
  next.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  return next;
}

export async function markConversationDelivered(
  myId: string,
  partnerId?: string,
  markRead = false,
): Promise<void> {
  const now = new Date().toISOString();
  const byRecipient = messagesTable()
    .update(markRead ? { delivered_at: now, read_at: now } : { delivered_at: now })
    .eq("recipient_id", myId);
  const col = markRead ? "read_at" : "delivered_at";
  if (partnerId) {
    await byRecipient.eq("sender_id", partnerId).is(col, null);
  } else {
    await byRecipient.is(col, null);
  }
}

export function useThreadMessages(myId: string | undefined, partnerId: string | undefined) {
  return useQuery({
    queryKey: ["chat-thread", myId, partnerId],
    enabled: !!myId && !!partnerId,
    queryFn: async () => {
      const { data, error } = await messagesTable()
        .select("*")
        .or(
          `and(sender_id.eq.${myId!},recipient_id.eq.${partnerId!}),and(sender_id.eq.${partnerId!},recipient_id.eq.${myId!})`,
        )
        .order("created_at", { ascending: true })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as ChatMessage[];
    },
  });
}

/** True when a chat's newest message was sent to me and I have not opened it yet. */
export function hasUnreadChat(
  latestByPartner: Record<string, MessageRow> | undefined,
  myId: string | undefined,
): boolean {
  if (!latestByPartner || !myId) return false;
  return Object.values(latestByPartner).some((m) => m.recipient_id === myId && !m.read_at);
}

export function useRecentChats(myId: string | undefined, refetchInterval?: number) {
  return useQuery({
    queryKey: ["chat-threads", myId],
    enabled: !!myId,
    ...(refetchInterval ? { refetchInterval } : {}),
    queryFn: async () => {
      const { data, error } = await messagesTable()
        .select("*")
        .or(`sender_id.eq.${myId!},recipient_id.eq.${myId!}`)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;

      const latestByPartner = new Map<string, MessageRow>();
      const partnerIds: string[] = [];
      for (const row of data ?? []) {
        const partnerId = row.sender_id === myId ? row.recipient_id : row.sender_id;
        if (!latestByPartner.has(partnerId)) {
          latestByPartner.set(partnerId, row);
          partnerIds.push(partnerId);
        }
      }

      let partnerProfiles: ProfileLite[] = [];
      if (partnerIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url")
          .in("id", partnerIds);
        partnerProfiles = (profiles ?? []) as ProfileLite[];
      }

      return {
        latestByPartner: Object.fromEntries(latestByPartner.entries()) as Record<
          string,
          MessageRow
        >,
        partnerProfiles,
      };
    },
  });
}

export function useSendMessage(myId: string | undefined, partnerId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ body, tempId }: { body: string; tempId: string }) => {
      if (!myId) throw new Error("Please sign in to send messages");
      const { data, error } = await messagesTable()
        .insert({
          sender_id: myId,
          recipient_id: partnerId,
          body,
        })
        .select("*")
        .single();
      if (error) throw error;
      if (!data) throw new Error("Message was not returned from database");
      return { row: data, tempId };
    },
    onMutate: async ({ body, tempId }) => {
      if (!myId) return;
      await qc.cancelQueries({ queryKey: ["chat-thread", myId, partnerId] });

      const optimistic: ChatMessage = {
        id: tempId,
        sender_id: myId,
        recipient_id: partnerId,
        body,
        delivered_at: null,
        read_at: null,
        created_at: new Date().toISOString(),
        clientStatus: "sending",
      };

      qc.setQueryData<ChatMessage[]>(["chat-thread", myId, partnerId], (prev) => {
        const current = prev ?? [];
        const withoutOldTemp = current.filter((m) => m.id !== tempId);
        return [...withoutOldTemp, optimistic];
      });
    },
    onSuccess: ({ row, tempId }) => {
      if (!myId) return;
      qc.setQueryData<ChatMessage[]>(["chat-thread", myId, partnerId], (prev) => {
        const withoutTemp = (prev ?? []).filter((m) => m.id !== tempId);
        return upsertOrderedMessage(withoutTemp, row);
      });
      void qc.invalidateQueries({ queryKey: ["chat-threads", myId] });
    },
    onError: (err, { tempId }) => {
      if (!myId) return;
      const errMsg = err instanceof Error ? err.message : "Could not send message";
      qc.setQueryData<ChatMessage[]>(["chat-thread", myId, partnerId], (prev) =>
        (prev ?? []).map((m) =>
          m.id === tempId ? { ...m, clientStatus: "failed", errorMessage: errMsg } : m,
        ),
      );
    },
  });
}

export function useMessagesRealtime(myId: string | undefined, activePartnerId: string | null) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!myId) return;

    const handleChange = (row: MessageRow) => {
      if (row.sender_id !== myId && row.recipient_id !== myId) return;
      const partnerId = row.sender_id === myId ? row.recipient_id : row.sender_id;

      qc.setQueryData<ChatMessage[]>(["chat-thread", myId, partnerId], (prev) => {
        if (!prev) return prev;
        return upsertOrderedMessage(prev, row);
      });

      void qc.invalidateQueries({ queryKey: ["chat-threads", myId] });

      // Acknowledge delivery (and read if thread is open) so sender receives live status update
      if (row.recipient_id === myId) {
        const isOpenThread = activePartnerId === partnerId;
        if (!row.delivered_at || (isOpenThread && !row.read_at)) {
          void markConversationDelivered(myId, partnerId, isOpenThread);
        }
      }
    };

    const channel = supabase
      .channel(`messages:${myId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${myId}`,
        },
        (payload) => handleChange(payload.new as MessageRow),
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `sender_id=eq.${myId}`,
        },
        (payload) => handleChange(payload.new as MessageRow),
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `sender_id=eq.${myId}`,
        },
        (payload) => handleChange(payload.new as MessageRow),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [myId, activePartnerId, qc]);
}
