/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Chat } from "@/components/chat";
import { ChatRequestError, streamChat } from "@/lib/chat";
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

vi.mock("@/lib/chat", async () => {
  const actual = await vi.importActual<typeof import("@/lib/chat")>("@/lib/chat");
  return {
    ...actual,
    streamChat: vi.fn(),
    submitAskBen: vi.fn(),
  };
});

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

  it("renders the opening message and a mobile starters control", () => {
    render(<Chat profile={fixtureProfile} profileAvailable />);

    expect(
      screen.getByText((content) => content.includes("fixture opening message for tests")),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Suggested questions/i })).toBeInTheDocument();
  });

  it("lists every starter in the mobile dropdown", async () => {
    const user = userEvent.setup();
    render(<Chat profile={fixtureProfile} profileAvailable />);

    await user.click(screen.getByRole("button", { name: /Suggested questions/i }));
    expect(
      screen.getByRole("option", { name: "Tell me about your experience." }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "How do you approach system design?" }),
    ).toBeInTheDocument();
  });

  it("exposes About Me and Under the Hood in the mobile menu", async () => {
    const user = userEvent.setup();
    render(<Chat profile={fixtureProfile} profileAvailable />);

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("link", { name: "About Me" })).toHaveAttribute("href", "#about");
    expect(screen.getByRole("link", { name: "Under the Hood" })).toHaveAttribute(
      "href",
      "#under-the-hood",
    );
    expect(screen.getByRole("heading", { name: "About Me" })).toBeInTheDocument();
  });

  it("marks the active stack in the architecture diagram by default", () => {
    render(<Chat profile={fixtureProfile} profileAvailable />);

    expect(screen.queryByText(/Live backend:/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Switch to Go backend/i })).toHaveAttribute(
      "href",
      "/#under-the-hood",
    );
    expect(screen.getByRole("link", { name: /Switch to Go backend/i })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: /Switch to Python backend/i })).toHaveAttribute(
      "href",
      "/?backend=python#under-the-hood",
    );
    expect(screen.getByRole("link", { name: /Open Angular frontend/i })).toHaveAttribute(
      "href",
      "http://localhost:4200/",
    );
    expect(screen.getByRole("heading", { name: "Why I built TalkToBen" })).toBeInTheDocument();
    expect(screen.getByText(/I built TalkToBen to make my résumé interactive/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "How TalkToBen works" })).toBeInTheDocument();
    expect(screen.getByText(/prompt grounding, not RAG/)).toBeInTheDocument();
    expect(screen.getByText(/JSONL log/)).toBeInTheDocument();
    expect(screen.getByText(/send that question to the real Ben\./)).toBeInTheDocument();
    expect(screen.getAllByText("Shared OpenAPI Contract").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Shared API Contract")).toBeInTheDocument();
    expect(
      screen.getByText("One API specification for both frontends and backends."),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "How I Build" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Technology Overview" })).toBeInTheDocument();
    expect(
      screen.getByText("Hover over a label to see how TalkToBen uses it."),
    ).toBeInTheDocument();
    expect(screen.getByText("Tap a label to see how TalkToBen uses it.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: /Terraform\. Provisions long-lived AWS resources in talktoben-infra\./,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Extras" })).toBeInTheDocument();
    expect(screen.getByText("Dev tools")).toBeInTheDocument();
    expect(screen.getByText("TalkToBen embed")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "/embed" })).toHaveAttribute(
      "href",
      `${window.location.origin}/embed`,
    );
    expect(screen.getByRole("heading", { name: "Explore the Source" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Learning by building" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "I built the TalkToBen chat interface in Next.js and Angular and implemented its API in Go and Python. The project gave me hands-on experience with languages and frameworks I'd used less, along with new tools for testing, deployment, and infrastructure.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "AI-assisted development" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "I direct the implementation in Cursor, which generates and revises the code and tests. I used Cursor with the GitHub CLI to open pull requests and set up GitHub Actions workflows, and with the AWS CLI to provision and configure the infrastructure. Repository-specific skills files guide Cursor on coding conventions, testing expectations, and architectural boundaries. I make the design decisions and review the changes.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Testing and verification" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "I use unit and integration tests to check behavior, with coverage gates on both APIs. Schemathesis checks both APIs against the shared OpenAPI contract, and Playwright checks layout and chat behavior across both frontends. I also run accessibility checks on the chat interface.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Build and deployment automation" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "I use Terraform to define long-lived AWS resources and GitHub Actions to run tests, build the apps, and deploy each implementation independently. The Next.js frontend and both APIs run in containers on AWS ECS Express Mode, while CloudFront serves the Angular frontend as a static site. A separate pipeline publishes knowledge updates to S3, so I can update the chat's source material without redeploying the app.",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /talktoben-infra/i })[0]).toHaveAttribute(
      "href",
      "https://github.com/bensbuilds/talktoben-infra",
    );
    expect(screen.getAllByText("Why I chose this").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /talktoben-ui-angular/i })[0]).toHaveAttribute(
      "href",
      "https://github.com/bensbuilds/talktoben-ui-angular",
    );
    const hood = document.getElementById("under-the-hood");
    expect(hood).not.toBeNull();
    expect(within(hood!).getAllByText("Active", { exact: true })).toHaveLength(2);
    expect(within(hood!).getAllByText("Switch", { exact: true })).toHaveLength(2);
    expect(within(hood!).getByRole("button", { name: /click here/i })).toBeInTheDocument();
    expect(within(hood!).getByRole("link", { name: /^whoisben\.dev$/i })).toHaveAttribute(
      "href",
      expect.stringMatching(/^https:\/\/whoisben\.dev\/\?/),
    );
    expect(screen.getAllByRole("link", { name: /talktoben-api-go/i })[0]).toHaveAttribute(
      "href",
      "https://github.com/bensbuilds/talktoben-api-go",
    );
    expect(screen.getAllByRole("link", { name: /talktoben-api-go/i })[0]).toHaveAttribute(
      "target",
      "_blank",
    );
    expect(screen.getAllByRole("link", { name: /talktoben-api-python/i })[0]).toHaveAttribute(
      "href",
      "https://github.com/bensbuilds/talktoben-api-python",
    );
  });

  it("keeps the audience on the embed URL and labels the link /embed", () => {
    window.history.replaceState(
      null,
      "",
      "/?for=fetch-data-platform-senior-backend-engineer-ii&devtools=1",
    );
    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      expect(screen.getByRole("link", { name: "/embed" })).toHaveAttribute(
        "href",
        `${window.location.origin}/embed?for=fetch-data-platform-senior-backend-engineer-ii`,
      );
    } finally {
      window.history.replaceState(null, "", "/");
    }
  });

  it("marks Python as active in the diagram when apiBackend is python", async () => {
    const user = userEvent.setup();
    render(<Chat profile={fixtureProfile} profileAvailable apiBackend="python" />);

    expect(screen.getByRole("heading", { name: "Under the Hood" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Switch to Python backend/i })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: /Open Angular frontend/i })).toHaveAttribute(
      "href",
      "http://localhost:4200/?backend=python",
    );
    const hood = document.getElementById("under-the-hood");
    expect(hood).not.toBeNull();
    expect(within(hood!).getByRole("button", { name: /click here/i })).toBeInTheDocument();
    expect(within(hood!).getByRole("link", { name: /^whoisben\.dev$/i })).toHaveAttribute(
      "href",
      expect.stringContaining("backend=python"),
    );
    expect(screen.getAllByRole("link", { name: /talktoben\.ai/i })[0]).toHaveAttribute(
      "href",
      "https://github.com/bensbuilds/talktoben.ai",
    );
    expect(screen.getAllByRole("link", { name: /talktoben-openapi/i })[0]).toHaveAttribute(
      "href",
      "https://github.com/bensbuilds/talktoben-openapi",
    );
    expect(screen.queryByRole("link", { name: /API reference/i })).not.toBeInTheDocument();
    const apiReference = screen.getByRole("button", { name: /^API reference\./i });
    await user.click(apiReference);
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "AWS needs to verify this account before CloudFront can serve it",
    );
    expect(screen.getAllByRole("link", { name: /talktoben-api-python/i })[0]).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });

  it("renders Worth asking lines as buttons and sends the clicked question", async () => {
    const user = userEvent.setup();
    render(
      <Chat
        profile={{
          ...fixtureProfile,
          openingMessage:
            "Hey — tuned for Affirm.\n\nWorth asking:\n• How does this map to Affirm?",
        }}
        profileAvailable
      />,
    );

    expect(screen.getByText(/tuned for Affirm/)).toBeInTheDocument();
    expect(screen.queryByText("Worth asking:")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tell me about your experience." }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "How does this map to Affirm?" }));

    expect(streamChat).toHaveBeenCalledWith(
      [{ role: "user", content: "How does this map to Affirm?" }],
      expect.any(Object),
      undefined,
    );
  });

  it("turns follow-up lines in an answer into buttons and leaves them out of the next request", async () => {
    const user = userEvent.setup();
    vi.mocked(streamChat).mockImplementation(async (_messages, handlers) => {
      handlers.onToken("I shipped the bank API.\n\nWorth asking:\n• What was the scale?");
      handlers.onDone();
    });

    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      await user.type(screen.getByRole("textbox", { name: "Message" }), "What did you build?");
      await user.click(screen.getByRole("button", { name: "Send message" }));

      expect(
        await screen.findByRole("button", { name: "What was the scale?" }),
      ).toBeInTheDocument();
      expect(screen.queryByText("Worth asking:")).not.toBeInTheDocument();
      expect(screen.getByText(/I shipped the bank API/)).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "What was the scale?" }));

      expect(streamChat).toHaveBeenLastCalledWith(
        [
          { role: "user", content: "What did you build?" },
          { role: "assistant", content: "I shipped the bank API." },
          { role: "user", content: "What was the scale?" },
        ],
        expect.any(Object),
        undefined,
      );
    } finally {
      vi.mocked(streamChat).mockReset();
    }
  });

  it("keeps Under the Hood off the embed surface", () => {
    render(<Chat profile={fixtureProfile} profileAvailable mode="embed" />);

    expect(screen.queryByRole("heading", { name: "Under the Hood" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open menu" })).not.toBeInTheDocument();
    expect(screen.getByText(/You've reached Ben's digital counterpart/)).toBeInTheDocument();
    expect(screen.queryByText(/fixture opening message/)).not.toBeInTheDocument();
  });

  it("uses the audience opening in the embed", () => {
    render(
      <Chat
        profile={{
          ...fixtureProfile,
          openingMessage:
            "Hey, Affirm team.\n\nWorth asking:\n• How does your partner-API experience fit Affirm?",
          audience: {
            id: "affirm-pba-growth",
            label: "Affirm — Senior Software Engineer, Backend (PBA - Growth)",
            company: "Affirm",
          },
        }}
        profileAvailable
        mode="embed"
      />,
    );

    expect(screen.getByText(/Hey, Affirm team/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "How does your partner-API experience fit Affirm?" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/You've reached Ben's digital counterpart/)).not.toBeInTheDocument();
  });

  it("does not show a tailored banner when an audience overlay is active", () => {
    render(
      <Chat
        profile={{
          ...fixtureProfile,
          audience: {
            id: "affirm-pba-growth",
            label: "Backend role",
            company: "Affirm",
          },
        }}
        profileAvailable
      />,
    );

    expect(screen.queryByText(/Tailored for/)).not.toBeInTheDocument();
    expect(screen.queryByText("Affirm")).not.toBeInTheDocument();
    expect(screen.queryByText(/Backend role/)).not.toBeInTheDocument();
  });

  it("switches the banner after the same question fails twice and keeps Retry", async () => {
    const user = userEvent.setup();
    vi.mocked(streamChat).mockRejectedValue(new ChatRequestError("hidden"));

    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      const message = screen.getByRole("textbox", { name: "Message" });
      await user.type(message, "What is next?");
      await user.click(screen.getByRole("button", { name: "Send message" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "An unexpected error occurred. Please retry.",
      );

      await user.click(screen.getByRole("button", { name: "Retry" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "This question still isn't going through. Retry, ask something else, or refresh the page.",
      );
      expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();

      await user.click(screen.getByRole("button", { name: "Retry" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "This question still isn't going through. Retry, ask something else, or refresh the page.",
      );
    } finally {
      vi.mocked(streamChat).mockReset();
    }
  });

  it("starts the first message again when a different question fails", async () => {
    const user = userEvent.setup();
    vi.mocked(streamChat).mockRejectedValue(new ChatRequestError("hidden", 429));

    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      const message = screen.getByRole("textbox", { name: "Message" });
      await user.type(message, "Same question");
      await user.click(screen.getByRole("button", { name: "Send message" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Too many requests right now. Please wait a moment and retry.",
      );

      await user.click(screen.getByRole("button", { name: "Retry" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Still too many requests. Wait a minute, then retry.",
      );

      await user.type(message, "A different question");
      await user.click(screen.getByRole("button", { name: "Send message" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Too many requests right now. Please wait a moment and retry.",
      );
    } finally {
      vi.mocked(streamChat).mockReset();
    }
  });

  it("starts the first message again after a later send succeeds", async () => {
    const user = userEvent.setup();
    vi.mocked(streamChat).mockRejectedValue(new ChatRequestError("hidden", 500));

    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      const message = screen.getByRole("textbox", { name: "Message" });
      await user.type(message, "First");
      await user.click(screen.getByRole("button", { name: "Send message" }));
      await user.click(await screen.findByRole("button", { name: "Retry" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "We're still having trouble on our side. Retry in a minute, or ask something else.",
      );

      vi.mocked(streamChat).mockImplementation(async (_messages, handlers) => {
        handlers.onToken("Recovered.");
        handlers.onDone();
      });
      await user.click(screen.getByRole("button", { name: "Retry" }));
      expect(await screen.findByText("Recovered.")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();

      vi.mocked(streamChat).mockRejectedValue(new ChatRequestError("hidden", 500));
      await user.type(message, "Second");
      await user.click(screen.getByRole("button", { name: "Send message" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Something went wrong on our side. Please retry.",
      );
    } finally {
      vi.mocked(streamChat).mockReset();
    }
  });
});
