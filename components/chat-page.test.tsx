/** @vitest-environment jsdom */
import type { ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ChatPage } from "@/components/chat-page";
import { loadChatProfile, profileFallback, type Profile } from "@/lib/profile";

vi.mock("next/server", () => ({
  connection: vi.fn(async () => undefined),
}));

const headerGet = vi.fn<(name: string) => string | null>();

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => ({ get: headerGet })),
}));

vi.mock("@/lib/profile", async () => {
  const actual = await vi.importActual<typeof import("@/lib/profile")>("@/lib/profile");
  return { ...actual, loadChatProfile: vi.fn() };
});

vi.mock("@/components/chat", () => ({
  Chat: ({
    mode,
    profileAvailable,
    profileError,
    audienceId,
    apiBackend,
  }: {
    mode?: string;
    profileAvailable?: boolean;
    profileError?: string;
    audienceId?: string;
    apiBackend?: string;
  }) => (
    <div>
      {`mode ${mode} available ${String(profileAvailable)} audience ${audienceId} backend ${apiBackend} ${profileError ?? ""}`}
    </div>
  ),
  ChatLoading: ({ mode }: { mode?: string }) => <p>loading {mode}</p>,
}));

const loaded: Profile = {
  ...profileFallback,
  audience: { id: "affirm-pba-growth", label: "Affirm", company: "Affirm" },
};

async function pageText(element: ReactNode): Promise<string> {
  const stream = await renderToReadableStream(element);
  await stream.allReady;
  return new Response(stream).text();
}

describe("ChatPage", () => {
  it("renders a loaded profile and prefers the overlay id", async () => {
    headerGet.mockImplementation((name) => (name === "x-forwarded-host" ? "talktoben.ai" : null));
    vi.mocked(loadChatProfile).mockResolvedValue({ ok: true, profile: loaded });

    const html = await pageText(
      <ChatPage searchParams={Promise.resolve({ for: "affirm-pba-growth" })} />,
    );

    expect(html).toContain("available true");
    expect(html).toContain("mode page");
    expect(html).toContain("audience affirm-pba-growth");
    expect(html).toContain("backend go");
  });

  it("renders the offline profile when the load fails", async () => {
    headerGet.mockReturnValue(null);
    vi.mocked(loadChatProfile).mockResolvedValue({ ok: false, message: "profile down" });

    const html = await pageText(
      <ChatPage searchParams={Promise.resolve({ backend: "python" })} mode="embed" />,
    );

    expect(html).toContain("profile down");
    expect(html).toContain("available false");
    expect(html).toContain("mode embed");
    expect(html).toContain("backend go");
  });

  it("keeps the search audience when the profile has no overlay", async () => {
    headerGet.mockImplementation((name) => (name === "host" ? "python.talktoben.ai" : null));
    vi.mocked(loadChatProfile).mockResolvedValue({ ok: true, profile: profileFallback });

    const html = await pageText(<ChatPage searchParams={Promise.resolve({ for: "fixture-co" })} />);

    expect(html).toContain("audience fixture-co");
    expect(html).toContain("backend go");
  });
});
