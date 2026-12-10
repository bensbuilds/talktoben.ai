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
});
