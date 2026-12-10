import { createFileRoute } from "@tanstack/react-router";
import { ChatScreen } from "@/components/app/ChatScreen";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () =>
    pageHead("Chat", "SnapLoop chat — message your friends and loop them in."),
  component: ChatScreen,
});
