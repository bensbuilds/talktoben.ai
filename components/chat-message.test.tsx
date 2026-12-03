/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AssistantReply } from "@/components/chat-message";
import type { ProjectCard } from "@/lib/assistant-markdown";

const project: ProjectCard = {
  id: "whoisben.dev",
  name: "whoisben.dev",
  url: "https://whoisben.dev",
  summary: "Portfolio site.",
};

const replyProps = {
  pending: false,
  showAskBen: false,
  askBenStatus: "idle" as const,
  onAskBen: vi.fn(),
};

describe("AssistantReply", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a list, inline code, and a bare URL without the protocol", () => {
    render(
      <AssistantReply
        {...replyProps}
        text={"Languages\n\n- Go\n- TypeScript\n\nSee https://whoisben.dev and `go test`."}
      />,
    );
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getByText("go test").tagName).toBe("CODE");
    const link = screen.getByRole("link", { name: "whoisben.dev" });
    expect(link).toHaveAttribute("href", "https://whoisben.dev");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("shows one profile card when the reply contains that URL", () => {
    render(
      <AssistantReply
        {...replyProps}
        text="I built https://whoisben.dev."
        projects={[project, { ...project, id: "again" }]}
      />,
    );
    expect(screen.getByText("Portfolio site.")).toBeInTheDocument();
    const cards = screen.getAllByRole("link", { name: "whoisben.dev. Portfolio site." });
    expect(cards).toHaveLength(1);
    expect(cards[0]).toHaveAttribute("href", "https://whoisben.dev");
  });

  it("leaves headings, bold, and raw HTML unstyled", () => {
    const { container } = render(
      <AssistantReply
        {...replyProps}
        text={'# Title\n\n**bold**\n\n<script>alert("x")</script>'}
      />,
    );
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(container.querySelector("strong, script, h1")).toBeNull();
    expect(container.textContent).toContain("Title");
    expect(container.textContent).toContain("bold");
    expect(container.textContent).toContain('alert("x")');
  });

  it("scrolls to Under the Hood and ignores an unsafe link", async () => {
    const user = userEvent.setup();
    const target = document.createElement("div");
    target.id = "under-the-hood";
    target.scrollIntoView = vi.fn();
    document.body.append(target);

    render(
      <AssistantReply
        {...replyProps}
        text={"See Under the Hood and [click](javascript:alert(1)) or [résumé](/files/resume.pdf)."}
      />,
    );

    await user.click(screen.getByRole("link", { name: "Under the Hood" }));
    expect(target.scrollIntoView).toHaveBeenCalled();
    expect(window.location.hash).toBe("#under-the-hood");
    expect(screen.queryByRole("link", { name: "click" })).not.toBeInTheDocument();
    expect(screen.getByText("click")).toBeInTheDocument();
    const resume = screen.getByRole("link", { name: "résumé" });
    expect(resume).toHaveAttribute("href", "/files/resume.pdf");
    expect(resume).not.toHaveAttribute("target");
  });

  it("shows waiting dots before the first token", () => {
    render(<AssistantReply {...replyProps} text="" pending />);
    expect(screen.getByLabelText("Waiting for reply")).toBeInTheDocument();
  });
});
