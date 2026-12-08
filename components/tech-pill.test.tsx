/** @vitest-environment jsdom */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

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
});
