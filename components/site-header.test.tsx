/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/site-header";

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("SiteHeader", () => {
  afterEach(() => {
    cleanup();
  });

  it("closes the section menu from a link, Escape, and an outside click", async () => {
    const user = userEvent.setup();
    render(<SiteHeader />);

    // The links stay mounted so the desktop header can show them. Closing the
    // menu only collapses the phone panel.
    expect(screen.getByRole("navigation", { name: "Page sections" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Under the Hood" })).toHaveAttribute(
      "href",
      "#under-the-hood",
    );

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await user.click(screen.getByRole("link", { name: "About Me" }));
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.keyboard("a");
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(document.body);
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
