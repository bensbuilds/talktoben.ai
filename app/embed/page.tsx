import { ChatPage } from "@/components/chat-page";
import type { ChatSearchParams } from "@/lib/profile";

type EmbedProps = {
  searchParams: Promise<ChatSearchParams>;
};

export default function EmbedPage({ searchParams }: EmbedProps) {
  return <ChatPage searchParams={searchParams} mode="embed" />;
}
