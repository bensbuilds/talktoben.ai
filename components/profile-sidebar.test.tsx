/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProfileSidebar } from "@/components/profile-sidebar";
import { profileFallback, type Profile } from "@/lib/profile";

vi.mock("next/image", () => ({
  default: (props: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element -- test stub
    <img alt={props.alt} src={props.src} />
  ),
}));

function profile(overrides: Partial<Profile> = {}): Profile {
  return {
    ...profileFallback,
    ...overrides,
    links: { ...profileFallback.links, ...overrides.links },
  };
}

describe("ProfileSidebar", () => {
  afterEach(() => {
    cleanup();
  });

  it("formats a 10-digit phone and a number that already includes the country code", () => {
    const { unmount } = render(
      <ProfileSidebar
        profile={profile({ links: { ...profileFallback.links, phone: "(555) 123-4567" } })}
      />,
    );
    expect(screen.getByRole("link", { name: "(555) 123-4567" })).toHaveAttribute(
      "href",
      "tel:+15551234567",
    );
    unmount();

    render(
      <ProfileSidebar
        profile={profile({ links: { ...profileFallback.links, phone: "1-555-123-4567" } })}
      />,
    );
    expect(screen.getByRole("link", { name: "(555) 123-4567" })).toHaveAttribute(
      "href",
      "tel:+15551234567",
    );
  });

  it("keeps a short or non-numeric phone as written", () => {
    const { unmount } = render(
      <ProfileSidebar profile={profile({ links: { ...profileFallback.links, phone: "abc" } })} />,
    );
    expect(screen.getByTitle("abc")).toBeInTheDocument();
    unmount();

    render(
      <ProfileSidebar profile={profile({ links: { ...profileFallback.links, phone: "123" } })} />,
    );
    expect(screen.getByRole("link", { name: "123" })).toHaveAttribute("href", "tel:+123");
    cleanup();

    render(
      <ProfileSidebar profile={profile({ links: { ...profileFallback.links, phone: "234" } })} />,
    );
    expect(screen.getByRole("link", { name: "234" })).toHaveAttribute("href", "tel:+1234");
  });

  it("labels a bare host, a path, and a value that is not a URL", () => {
    render(
      <ProfileSidebar
        profile={profile({
          links: {
            email: "ben@example.invalid",
            phone: "",
            website: "https://www.example.invalid/resume",
            linkedin: "notaurl",
            github: "https://github.com",
          },
        })}
      />,
    );

    expect(screen.getByRole("link", { name: "example.invalid" })).toHaveAttribute(
      "href",
      expect.stringContaining("https://www.example.invalid/resume"),
    );
    expect(screen.getByRole("link", { name: "ben@example.invalid" })).toHaveAttribute(
      "href",
      "mailto:ben@example.invalid",
    );
    expect(screen.getByTitle("notaurl")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "github.com" })).toBeInTheDocument();
  });

  it("keeps a website that is not a URL, and names missing social links", () => {
    render(
      <ProfileSidebar
        profile={profile({
          links: {
            ...profileFallback.links,
            website: "not a url",
            linkedin: "",
            github: "",
          },
        })}
      />,
    );

    expect(screen.getByRole("link", { name: "not a url" })).toHaveAttribute("href", "not a url");
    expect(screen.getByText("LinkedIn (soon)")).toBeInTheDocument();
    expect(screen.getByText("GitHub (soon)")).toBeInTheDocument();
  });

  it("shows the résumé host and an initial when the photo and website are missing", () => {
    render(
      <ProfileSidebar
        variant="page"
        profile={profile({
          photoUrl: "",
          summary: "",
          links: { ...profileFallback.links, website: "", phone: "", email: "" },
        })}
      />,
    );

    expect(screen.getByText("B")).toBeInTheDocument();
    expect(screen.getByText("whoisben.dev (soon)")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "PDF résumé" })).toHaveAttribute("download");
    expect(screen.queryByText(profileFallback.summary)).not.toBeInTheDocument();
  });

  it("puts résumé downloads above the contact links and the site above LinkedIn", () => {
    render(<ProfileSidebar profile={profile()} />);
    const regions = [...document.querySelectorAll("[data-region^='chip-']")].map((element) =>
      element.getAttribute("data-region"),
    );
    expect(regions.indexOf("chip-resume")).toBeLessThan(regions.indexOf("chip-email"));
    expect(regions.indexOf("chip-website")).toBeLessThan(regions.indexOf("chip-linkedin"));
    expect(regions.indexOf("chip-linkedin")).toBeLessThan(regions.indexOf("chip-github"));
  });

  it("shows the summary on the page layout", () => {
    render(<ProfileSidebar variant="page" profile={profile()} />);
    expect(screen.getByText(profileFallback.summary)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Portrait of Benjamin" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Benjamin Gregg" })).toBeInTheDocument();
  });
});
