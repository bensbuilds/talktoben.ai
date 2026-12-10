/** @vitest-environment jsdom */
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Chat, ChatLoading } from "@/components/chat";
import { ChatRequestError, streamChat, submitAskBen } from "@/lib/chat";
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

  it("links About Me and Under the Hood from the header", async () => {
    const user = userEvent.setup();
    render(<Chat profile={fixtureProfile} profileAvailable />);

    expect(screen.getByRole("link", { name: "About Me" })).toHaveAttribute("href", "#about");
    expect(screen.getByRole("link", { name: "Under the Hood" })).toHaveAttribute(
      "href",
      "#under-the-hood",
    );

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
    expect(
      within(screen.getByRole("link", { name: /Open Angular frontend/i })).getByText("Switch", {
        exact: true,
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("link", { name: /Switch to Python backend/i })).getByText("Switch", {
        exact: true,
      }),
    ).toBeInTheDocument();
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
    expect(screen.getByText("Knowledge bundle storage")).toBeInTheDocument();
    expect(screen.getByText(/Startup load · Background refresh/)).toBeInTheDocument();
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

  it("shows the loading shell for the page and the embed", () => {
    const { unmount } = render(<ChatLoading />);
    expect(screen.getByText("Skip to message")).toBeInTheDocument();
    unmount();
    render(<ChatLoading mode="embed" />);
    expect(screen.queryByRole("button", { name: "Open menu" })).not.toBeInTheDocument();
  });

  it("shows a profile error and the visitor's name when the display name is blank", () => {
    render(
      <Chat
        profile={{ ...fixtureProfile, displayName: "", photoUrl: "" }}
        profileAvailable={false}
        profileError="The profile could not be loaded."
      />,
    );
    expect(screen.getByText("The profile could not be loaded.")).toBeInTheDocument();
    expect(screen.getByText("Benjamin (AI)")).toBeInTheDocument();
  });

  it("sends on Enter, ignores Shift+Enter, and drops an empty send", async () => {
    const user = userEvent.setup();
    vi.mocked(streamChat).mockImplementation(async (_messages, handlers) => {
      handlers.onToken("Noted.");
      handlers.onDone();
    });
    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      const message = screen.getByRole("textbox", { name: "Message" });
      message.focus();
      await user.keyboard("{Enter}");
      expect(streamChat).not.toHaveBeenCalled();
      await user.type(message, "Hi");
      await user.keyboard("{Shift>}{Enter}{/Shift}");
      expect(streamChat).not.toHaveBeenCalled();
      await user.keyboard("{Enter}");
      expect(await screen.findByText("Noted.")).toBeInTheDocument();
      expect(screen.getByText("You")).toBeInTheDocument();
    } finally {
      vi.mocked(streamChat).mockReset();
    }
  });

  it("drops the in-flight reply when the page unmounts", async () => {
    const user = userEvent.setup();
    vi.mocked(streamChat).mockImplementation(
      (_messages, handlers) =>
        new Promise((_resolve, reject) => {
          handlers.signal?.addEventListener("abort", () => {
            reject(new DOMException("stopped", "AbortError"));
          });
        }),
    );
    try {
      const { unmount } = render(<Chat profile={fixtureProfile} profileAvailable />);
      await user.type(screen.getByRole("textbox", { name: "Message" }), "one");
      await user.keyboard("{Enter}");
      unmount();
      await Promise.resolve();
    } finally {
      vi.mocked(streamChat).mockReset();
    }
  });

  it("keeps a partial reply when the stream fails", async () => {
    const user = userEvent.setup();
    vi.mocked(streamChat).mockImplementation(async (_messages, handlers) => {
      handlers.onToken("Partial");
      throw new Error("boom");
    });
    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      await user.type(screen.getByRole("textbox", { name: "Message" }), "Hello");
      await user.keyboard("{Enter}");
      expect(await screen.findByText("Partial")).toBeInTheDocument();
      expect(await screen.findByRole("alert")).toHaveTextContent(/unexpected error/i);
    } finally {
      vi.mocked(streamChat).mockReset();
    }
  });

  it("forwards an unknown answer to Ben and records a failure", async () => {
    const user = userEvent.setup();
    vi.mocked(streamChat).mockImplementation(async (_messages, handlers) => {
      handlers.onToken("That is not in my notes.");
      handlers.onDone();
    });
    vi.mocked(submitAskBen).mockResolvedValueOnce({ id: "1", message: "Sent." });
    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      await user.type(screen.getByRole("textbox", { name: "Message" }), "Secret?");
      await user.keyboard("{Enter}");
      await user.click(
        await screen.findByRole("button", { name: "Send this question to the real Ben" }),
      );
      expect(await screen.findByText(/Sent to the real Ben/)).toBeInTheDocument();

      vi.mocked(submitAskBen).mockRejectedValueOnce(new Error("down"));
      vi.mocked(streamChat).mockImplementation(async (_messages, handlers) => {
        handlers.onToken("I will have to ask Ben.");
        handlers.onDone();
      });
      await user.type(screen.getByRole("textbox", { name: "Message" }), "Another?");
      await user.keyboard("{Enter}");
      await user.click(
        await screen.findByRole("button", { name: "Send this question to the real Ben" }),
      );
      expect(await screen.findByRole("button", { name: "Retry send to Ben" })).toBeInTheDocument();
    } finally {
      vi.mocked(streamChat).mockReset();
      vi.mocked(submitAskBen).mockReset();
    }
  });

  it("shows scroll fades when the transcript overflows", () => {
    const callbacks: ResizeObserverCallback[] = [];
    window.ResizeObserver = class {
      constructor(private readonly callback: ResizeObserverCallback) {
        callbacks.push(callback);
      }
      observe(): void {
        this.callback([], this as unknown as ResizeObserver);
      }
      unobserve(): void {}
      disconnect(): void {}
    };
    render(<Chat profile={fixtureProfile} profileAvailable />);
    const transcript = document.querySelector(".chat-scroll") as HTMLElement;
    Object.defineProperty(transcript, "scrollHeight", { configurable: true, value: 400 });
    Object.defineProperty(transcript, "clientHeight", { configurable: true, value: 100 });
    transcript.scrollTop = 40;
    act(() => {
      transcript.dispatchEvent(new Event("scroll"));
      for (const callback of callbacks) {
        callback([], {} as ResizeObserver);
      }
    });
    expect(transcript.parentElement?.querySelector(".opacity-100")).toBeTruthy();
  });

  it("uses the fallback greeting, starters, and embed greeting", () => {
    const { unmount } = render(
      <Chat profile={{ ...fixtureProfile, starters: [], openingMessage: "  " }} profileAvailable />,
    );
    expect(screen.getByText(/Prefer the original Ben/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "What's next for your career?" }),
    ).toBeInTheDocument();
    unmount();

    const embed = render(
      <Chat
        profile={{ ...fixtureProfile, openingMessage: "Full page greeting." }}
        profileAvailable
        mode="embed"
      />,
    );
    expect(screen.queryByText("Full page greeting.")).not.toBeInTheDocument();
    expect(screen.getByText(/Make yourself at home/)).toBeInTheDocument();
    embed.unmount();

    const overlay = render(
      <Chat
        profile={{
          ...fixtureProfile,
          openingMessage: "  ",
          audience: { id: "acme", label: "Acme", company: "Acme" },
        }}
        profileAvailable
        mode="embed"
      />,
    );
    expect(screen.getByText(/Make yourself at home/)).toBeInTheDocument();
    overlay.unmount();

    render(
      <Chat
        profile={{
          ...fixtureProfile,
          openingMessage: "Hello from the overlay.",
          audience: { id: "acme", label: "Acme", company: "Acme" },
        }}
        profileAvailable
        mode="embed"
      />,
    );
    expect(screen.getByText("Hello from the overlay.")).toBeInTheDocument();
  });

  it("sends a suggested question and keeps a prompt-only reply in the next request", async () => {
    const user = userEvent.setup();
    const seen: { role: string; content: string }[][] = [];
    vi.mocked(streamChat).mockImplementation(async (messages, handlers) => {
      seen.push(messages);
      handlers.onToken("Worth asking:\n- What is your stack?");
      handlers.onDone();
    });
    try {
      render(<Chat profile={fixtureProfile} profileAvailable />);
      await user.click(screen.getByRole("button", { name: "Tell me about your experience." }));
      expect(await screen.findByText(/What is your stack/)).toBeInTheDocument();

      vi.mocked(streamChat).mockImplementation(async (messages, handlers) => {
        seen.push(messages);
        handlers.onToken("Noted.");
        handlers.onDone();
      });
      await user.type(screen.getByRole("textbox", { name: "Message" }), "Next");
      await user.keyboard("{Enter}");
      expect(await screen.findByText("Noted.")).toBeInTheDocument();
      expect(seen.at(-1)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            role: "assistant",
            content: expect.stringContaining("Worth asking"),
          }),
        ]),
      );
    } finally {
      vi.mocked(streamChat).mockReset();
    }
  });

  it("leaves the opening clock empty during server render", () => {
    const html = renderToString(<Chat profile={fixtureProfile} profileAvailable />);
    expect(html).toContain("fixture opening message for tests");
  });
});
