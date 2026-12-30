import { ChatPage } from "@/components/chat-page";
import type { ChatSearchParams } from "@/lib/profile";
import { homeMetadata } from "@/lib/site-metadata";

export const metadata = homeMetadata;

type HomeProps = {
  searchParams: Promise<ChatSearchParams>;
};

export default function Home({ searchParams }: HomeProps) {
  return <ChatPage searchParams={searchParams} />;
}
