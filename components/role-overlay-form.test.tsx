/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import RolesPage, { metadata } from "@/app/roles/page";
import { RoleOverlayForm } from "@/components/role-overlay-form";
import { RoleOverlayError } from "@/lib/role-overlay";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/lib/role-overlay", async () => {
  const actual = await vi.importActual<typeof import("@/lib/role-overlay")>("@/lib/role-overlay");
  return { ...actual, createRoleOverlay: vi.fn() };
});

import { createRoleOverlay } from "@/lib/role-overlay";

const createMock = vi.mocked(createRoleOverlay);

afterEach(() => {
  cleanup();
  push.mockReset();
  createMock.mockReset();
});

function submitUrl(value: string) {
  fireEvent.change(screen.getByLabelText("Role URL"), { target: { value } });
  fireEvent.submit(screen.getByLabelText("Role URL").closest("form")!);
}

describe("RoleOverlayForm", () => {
  it("asks for a link before calling the API", async () => {
    const user = userEvent.setup();
    render(<RoleOverlayForm />);
    const input = screen.getByLabelText("Role URL");
    await user.type(input, "   ");
    input.removeAttribute("required");
    await user.click(screen.getByRole("button", { name: "Create overlay" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/https link/);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("shows progress and opens the overlay", async () => {
    createMock.mockImplementation(async (_url, handlers) => {
      handlers.onProgress({ step: "check", label: "Checking the link" });
      handlers.onProgress({ step: "write", label: "Writing the overlay" });
      return { id: "role-1", label: "Example — Role", company: "Example" };
    });
    render(<RoleOverlayForm />);
    submitUrl("https://example.com/jobs/1");
    expect(await screen.findByText("Writing the overlay")).toBeInTheDocument();
    expect(await screen.findByText("Checking the link")).toBeInTheDocument();
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/?for=role-1"));
  });

  it("shows a create failure", async () => {
    createMock.mockRejectedValue(new RoleOverlayError("the posting could not be fetched"));
    render(<RoleOverlayForm />);
    submitUrl("https://example.com/jobs/1");
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be fetched/);
  });

  it("ignores a second submit while one is running", async () => {
    let release: (value: { id: string; label: string; company: string }) => void = () => undefined;
    createMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    render(<RoleOverlayForm />);
    submitUrl("https://example.com/jobs/1");
    expect(await screen.findByRole("button", { name: "Creating overlay" })).toBeDisabled();
    submitUrl("https://example.com/jobs/1");
    expect(createMock).toHaveBeenCalledTimes(1);
    release({ id: "role-1", label: "Example — Role", company: "Example" });
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/?for=role-1"));
  });

  it("renders the roles page", () => {
    expect(metadata.title).toBe("Create a role overlay");
    render(<RolesPage />);
    expect(screen.getByRole("heading", { name: "Create a role overlay" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "job applications" })).toHaveAttribute(
      "href",
      "https://docs.google.com/spreadsheets/d/1URrJMiuRYmvPCHID-L2xsfJhwjzqYlKXhmWZ-izEJz0/edit?gid=0#gid=0",
    );
  });

  it("shows generic copy for an unexpected throw", async () => {
    createMock.mockRejectedValue("nope");
    render(<RoleOverlayForm />);
    submitUrl("https://example.com/jobs/1");
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be created/);
  });
});
