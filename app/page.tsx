import { Suspense } from "react";
import { connection } from "next/server";
import { headers } from "next/headers";
import { Chat, ChatLoading } from "@/components/chat";
import {
  getProfile,
  normalizeAudienceId,
  resolveApiBackend,
  unavailableProfile,
  type Profile,
} from "@/lib/profile";

type HomeProps = {
  searchParams: Promise<{ for?: string | string[]; lang?: string | string[] }>;
};

export default function Home({ searchParams }: HomeProps) {
  return (
    <Suspense fallback={<ChatLoading />}>
      <ChatFromProfile searchParams={searchParams} />
    </Suspense>
  );
}

async function ChatFromProfile({
  searchParams,
}: {
  searchParams: Promise<{ for?: string | string[]; lang?: string | string[] }>;
}) {
  // Keep the chat shell out of the static prerender so `next build` does not
  // need the API, and each visit reads the latest public profile.
  await connection();
  const params = await searchParams;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const rawFor = Array.isArray(params.for) ? params.for[0] : params.for;
  const rawLang = Array.isArray(params.lang) ? params.lang[0] : params.lang;
  const audienceId = normalizeAudienceId(rawFor);
  const search = rawLang ? `?lang=${encodeURIComponent(rawLang)}` : "";
  const apiBackend = resolveApiBackend(host, search);
  const loaded = await loadChatProfile(audienceId, host, search);
  if (!loaded.ok) {
    return (
      <Chat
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
      profile={loaded.profile}
      profileAvailable
      audienceId={loaded.profile.audience?.id ?? audienceId}
      apiBackend={apiBackend}
    />
  );
}

async function loadChatProfile(
  audienceId: string,
  host?: string | null,
  search?: string | null,
): Promise<{ ok: true; profile: Profile } | { ok: false; message: string }> {
  try {
    return { ok: true, profile: await getProfile(audienceId || undefined, host, search) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The profile could not be loaded.";
    return { ok: false, message };
  }
}
