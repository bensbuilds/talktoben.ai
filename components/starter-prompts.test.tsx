/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StarterPrompts } from "@/components/starter-prompts";

const starters = ["Tell me about your experience.", "What's your tech stack?"];

describe("StarterPrompts", () => {
  afterEach(() => {
    cleanup();
  });

  it("sends a mobile question and closes on Escape or an outside click", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<StarterPrompts starters={starters} disabled={false} onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: /Suggested questions/i }));
    await user.click(screen.getByRole("option", { name: starters[0] }));
    expect(onSelect).toHaveBeenCalledWith(starters[0]);
    expect(screen.queryByRole("listbox", { name: "Suggested questions" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Suggested questions/i }));
    await user.keyboard("a");
    expect(screen.getByRole("listbox", { name: "Suggested questions" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox", { name: "Suggested questions" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Suggested questions/i }));
    await user.click(document.body);
    expect(screen.queryByRole("listbox", { name: "Suggested questions" })).not.toBeInTheDocument();
  });

  it("sends a featured card and a question from the desktop More menu", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<StarterPrompts starters={starters} disabled={false} onSelect={onSelect} />);

    await user.click(screen.getByRole("button", { name: starters[1] }));
    expect(onSelect).toHaveBeenCalledWith(starters[1]);

    await user.click(screen.getByRole("button", { name: "More questions" }));
    await user.click(screen.getByRole("option", { name: "How do you approach system design?" }));
    expect(onSelect).toHaveBeenCalledWith("How do you approach system design?");
    expect(screen.queryByRole("listbox", { name: "More questions" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "More questions" }));
    await user.click(document.body);
    expect(screen.queryByRole("listbox", { name: "More questions" })).not.toBeInTheDocument();
  });
});
