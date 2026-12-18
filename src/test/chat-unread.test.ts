import { describe, expect, it } from "vitest";
import { hasUnreadChat, type MessageRow } from "@/lib/chat";

const msg = (over: Partial<MessageRow>): MessageRow => ({
  id: "m1",
  sender_id: "friend",
  recipient_id: "me",
  body: "yoo",
  delivered_at: null,
  read_at: null,
  created_at: "2026-12-17T08:00:00Z",
  ...over,
});

describe("Chat button new-message dot", () => {
  it("shows when a friend's newest message is unopened", () => {
    expect(hasUnreadChat({ friend: msg({}) }, "me")).toBe(true);
  });
  it("is gone once the message is opened", () => {
    expect(hasUnreadChat({ friend: msg({ read_at: "2026-12-17T08:01:00Z" }) }, "me")).toBe(false);
  });
  it("does not show for my own sent message", () => {
    expect(hasUnreadChat({ friend: msg({ sender_id: "me", recipient_id: "friend" }) }, "me")).toBe(false);
  });
});
