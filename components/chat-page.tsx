import { Suspense } from "react";
import { connection } from "next/server";
import { headers } from "next/headers";
import { Chat, ChatLoading } from "@/components/chat";
import {
  loadChatProfile,
  parseChatSearchParams,
  resolveApiBackend,
  unavailableProfile,
  type ChatSearchParams,
} from "@/lib/profile";

type ChatPageProps = {
  searchParams: Promise<ChatSearchParams>;
  mode?: "page" | "embed";
};

/** Shared Server Component entry for both `/` and `/embed`. */
export function ChatPage({ searchParams, mode = "page" }: ChatPageProps) {
  return (
    <Suspense fallback={<ChatLoading mode={mode} />}>
      <ChatFromProfile searchParams={searchParams} mode={mode} />
    </Suspense>
  );
}

async function ChatFromProfile({ searchParams, mode = "page" }: ChatPageProps) {
  // Keep the chat shell out of the static prerender so `next build` does not
  // need the API, and each visit reads the latest public profile.
  await connection();
  const params = await searchParams;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const { audienceId, search } = parseChatSearchParams(params);
  const apiBackend = resolveApiBackend(host, search);
  const loaded = await loadChatProfile(audienceId, host, search);
  if (!loaded.ok) {
    return (
      <Chat
        mode={mode}
        profile={unavailableProfile(loaded.message)}
        profileAvailable={false}
        profileError={loaded.message}
        audienceId={audienceId}
        apiBackend={apiBackend}
      />
    );
  }
  return (
    <Chat
      mode={mode}
      profile={loaded.profile}
      profileAvailable
      audienceId={loaded.profile.audience?.id ?? audienceId}
      apiBackend={apiBackend}
    />
  );
}
