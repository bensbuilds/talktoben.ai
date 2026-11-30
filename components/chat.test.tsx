/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Chat } from "@/components/chat";
import type { Profile } from "@/lib/profile";

vi.mock("next/image", () => ({
  default: (props: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    <img alt={props.alt} src={props.src} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/lib/chat", () => ({
  ChatRequestError: class ChatRequestError extends Error {},
  publicChatError: (error: unknown) => (error instanceof Error ? error.message : "error"),
  streamChat: vi.fn(),
  submitAskBen: vi.fn(),
}));

const fixtureProfile: Profile = {
  name: "Benjamin",
  displayName: "Ben",
  headline: "Senior Software Engineer",
  location: "Columbus, Ohio",
  summary: "Fixture summary.",
  photoUrl: "/images/portraits/portrait.jpg",
  disclosure: "You are talking with an AI representation of Benjamin, not with Benjamin directly.",
  placeholder: false,
  focusAreas: [{ title: "Experience", detail: "Fixture detail." }],
  skills: ["Go", "TypeScript"],
  starters: ["Tell me about your experience.", "What's your tech stack?"],
  openingMessage: "Hey — fixture opening message for tests.",
  links: {
    email: "",
    linkedin: "https://linkedin.example.invalid/in/fixture",
    github: "https://github.example.invalid/fixture",
    phone: "",
    website: "https://fixture.example.invalid",
  },
};

describe("Chat", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the opening message and starters", () => {
    render(<Chat profile={fixtureProfile} profileAvailable />);

    expect(screen.getByText("Hey — fixture opening message for tests.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tell me about your experience." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "What's your tech stack?" })).toBeInTheDocument();
  });

  it("labels the live backend as Go by default", () => {
    render(<Chat profile={fixtureProfile} profileAvailable />);

    expect(screen.getByText("Live backend:")).toBeInTheDocument();
    expect(screen.getByText("Go", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Go API")).toBeInTheDocument();
  });

  it("labels the live backend as Python when apiBackend is python", () => {
    render(<Chat profile={fixtureProfile} profileAvailable apiBackend="python" />);

    expect(screen.getByText("Python (FastAPI)")).toBeInTheDocument();
    expect(screen.getByText("Python API")).toBeInTheDocument();
  });

  it("keeps Under the Hood off the embed surface", () => {
    render(<Chat profile={fixtureProfile} profileAvailable mode="embed" />);

    expect(screen.queryByRole("heading", { name: "Under the Hood" })).not.toBeInTheDocument();
  });
});
