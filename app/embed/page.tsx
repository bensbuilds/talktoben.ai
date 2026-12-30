import { ChatPage } from "@/components/chat-page";
import type { ChatSearchParams } from "@/lib/profile";
import { embedMetadata } from "@/lib/site-metadata";

export const metadata = embedMetadata;

type EmbedProps = {
  searchParams: Promise<ChatSearchParams>;
};

export default function EmbedPage({ searchParams }: EmbedProps) {
  return <ChatPage searchParams={searchParams} mode="embed" />;
}
