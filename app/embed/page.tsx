import { Suspense } from "react";
import { connection } from "next/server";
import { Chat, ChatLoading } from "@/components/chat";
import { getProfile, normalizeAudienceId, unavailableProfile, type Profile } from "@/lib/profile";

type EmbedProps = {
  searchParams: Promise<{ for?: string | string[] }>;
};

export default function EmbedPage({ searchParams }: EmbedProps) {
  return (
    <Suspense fallback={<ChatLoading mode="embed" />}>
      <EmbedChat searchParams={searchParams} />
    </Suspense>
  );
}

async function EmbedChat({
  searchParams,
}: {
  searchParams: Promise<{ for?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const rawFor = Array.isArray(params.for) ? params.for[0] : params.for;
  const audienceId = normalizeAudienceId(rawFor);
  const loaded = await loadChatProfile(audienceId);
  if (!loaded.ok) {
    return (
      <Chat
        mode="embed"
        profile={unavailableProfile(loaded.message)}
        profileAvailable={false}
        profileError={loaded.message}
        audienceId={audienceId}
      />
    );
  }
  return (
    <Chat
      mode="embed"
      profile={loaded.profile}
      profileAvailable
      audienceId={loaded.profile.audience?.id ?? audienceId}
    />
  );
}

async function loadChatProfile(
  audienceId: string,
): Promise<{ ok: true; profile: Profile } | { ok: false; message: string }> {
  try {
    return { ok: true, profile: await getProfile(audienceId || undefined) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The profile could not be loaded.";
    return { ok: false, message };
  }
}
