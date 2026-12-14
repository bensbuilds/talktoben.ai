/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TechPill } from "@/components/tech-pill";

describe("TechPill", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the TalkToBen-specific summary on click", async () => {
    const user = userEvent.setup();
    render(
      <TechPill
        label="Terraform"
        summary="Provisions long-lived AWS resources in talktoben-infra."
      />,
    );

    await user.click(screen.getByRole("button", { name: /Terraform/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Provisions long-lived AWS resources in talktoben-infra."),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Terraform/i })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("shows the summary on hover", async () => {
    const user = userEvent.setup();
    render(
      <TechPill label="SSE" summary="Chat streams assistant tokens over Server-Sent Events." />,
    );

    await user.hover(screen.getByRole("button", { name: /SSE/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Chat streams assistant tokens over Server-Sent Events."),
      ).toBeInTheDocument();
    });
  });

  it("exposes the summary to assistive tech on the trigger", () => {
    render(
      <TechPill label="SSE" summary="Chat streams assistant tokens over Server-Sent Events." />,
    );

    expect(
      screen.getByRole("button", {
        name: "SSE. Chat streams assistant tokens over Server-Sent Events.",
      }),
    ).toBeInTheDocument();
  });

  it("closes a hover tip after a delay, and a pinned tip from Escape or an outside click", async () => {
    vi.useFakeTimers();
    const { unmount } = render(<TechPill label="SSE" summary="Streams tokens." />);
    const button = screen.getByRole("button", { name: /SSE/ });

    fireEvent.mouseEnter(button);
    fireEvent.mouseLeave(button);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    fireEvent.click(button);
    fireEvent.mouseLeave(button);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    fireEvent.pointerDown(button);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    fireEvent.click(button);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    fireEvent.click(button);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.click(button);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    fireEvent.mouseEnter(button);
    fireEvent.mouseLeave(button);
    unmount();
    vi.useRealTimers();
  });

  it("slides a right-edge popup back into the Technology Overview section", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <div data-region="hood-tech">
        <TechPill label="DynamoDB" summary="Shared per-address counters for Ask Ben." />
      </div>,
    );
    const section = container.querySelector("[data-region='hood-tech']") as HTMLElement;
    const anchor = container.querySelector("span") as HTMLElement;
    window.innerWidth = 800;
    vi.spyOn(section, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      width: 400,
      height: 200,
      top: 0,
      right: 400,
      bottom: 200,
      left: 0,
      toJSON() {
        return {};
      },
    });
    const anchorRect = vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue({
      x: 200,
      y: 40,
      width: 80,
      height: 24,
      top: 40,
      right: 280,
      bottom: 64,
      left: 200,
      toJSON() {
        return {};
      },
    });
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function mockWidth(
      this: HTMLElement,
    ) {
      if (this.getAttribute("role") !== "tooltip") {
        return 0;
      }
      const max = this.style.maxWidth;
      return max.endsWith("px") ? Math.min(256, Number.parseFloat(max)) : 256;
    });

    await user.click(screen.getByRole("button", { name: /DynamoDB/ }));
    const tip = screen.getByRole("tooltip");
    expect(tip.style.transform).toBe("translateX(-64px)");

    anchorRect.mockReturnValue({
      x: 16,
      y: 40,
      width: 80,
      height: 24,
      top: 40,
      right: 96,
      bottom: 64,
      left: 16,
      toJSON() {
        return {};
      },
    });
    fireEvent(window, new Event("resize"));
    expect(tip.style.transform).toBe("");
    vi.restoreAllMocks();
  });
});
