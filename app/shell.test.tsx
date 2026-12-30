/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import EmbedPage, { metadata as embedPageMetadata } from "@/app/embed/page";
import ErrorPage from "@/app/error";
import GlobalError from "@/app/global-error";
import { GET } from "@/app/health/route";
import RootLayout, { metadata as rootMetadata } from "@/app/layout";
import Home, { metadata as homePageMetadata } from "@/app/page";
import { embedMetadata, homeMetadata, siteMetadata } from "@/lib/site-metadata";

vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "font-sans" }),
  Geist_Mono: () => ({ variable: "font-mono" }),
}));

vi.mock("@/components/chat-page", () => ({
  ChatPage: ({ mode }: { mode?: string }) => <div>chat {mode ?? "page"}</div>,
}));

vi.mock("@/components/recoverable-error", () => ({
  RecoverableError: ({ retry }: { retry: () => void }) => (
    <button type="button" onClick={retry}>
      Try again
    </button>
  ),
}));

describe("app shell", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the home page and the embed through the shared chat page", () => {
    const searchParams = Promise.resolve({});
    const { unmount } = render(<Home searchParams={searchParams} />);
    expect(screen.getByText("chat page")).toBeInTheDocument();
    unmount();

    render(<EmbedPage searchParams={searchParams} />);
    expect(screen.getByText("chat embed")).toBeInTheDocument();
  });

  it("exports share metadata, a home canonical, and embed noindex", () => {
    expect(rootMetadata).toBe(siteMetadata);
    expect(homePageMetadata).toBe(homeMetadata);
    expect(embedPageMetadata).toBe(embedMetadata);
  });

  it("renders the root layout around the page", () => {
    render(
      <RootLayout>
        <p>Child</p>
      </RootLayout>,
    );
    expect(screen.getByText("Child")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
  });

  it("renders the route and root error fallbacks", async () => {
    const retry = vi.fn();
    const { unmount } = render(<ErrorPage error={new Error("segment")} retry={retry} />);
    await screen.getByRole("button", { name: "Try again" }).click();
    expect(retry).toHaveBeenCalledOnce();
    unmount();

    render(<GlobalError error={new Error("root")} retry={retry} />);
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
  });

  it("answers the health check", async () => {
    const response = GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });
});
