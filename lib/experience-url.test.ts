import { describe, expect, it } from "vitest";
import { isWhoisbenWebsite, withExperienceParams } from "@/lib/experience-url";

describe("isWhoisbenWebsite", () => {
  it("accepts whoisben.dev with or without www", () => {
    expect(isWhoisbenWebsite("https://whoisben.dev")).toBe(true);
    expect(isWhoisbenWebsite("https://www.whoisben.dev/")).toBe(true);
    expect(isWhoisbenWebsite("https://whoisben.dev/resume")).toBe(true);
  });

  it("rejects other hosts and invalid URLs", () => {
    expect(isWhoisbenWebsite("https://talktoben.ai")).toBe(false);
    expect(isWhoisbenWebsite("https://whoisben.dev.evil.com")).toBe(false);
    expect(isWhoisbenWebsite("not a url")).toBe(false);
    expect(isWhoisbenWebsite("")).toBe(false);
  });
});

describe("withExperienceParams", () => {
  it("appends theme, frontend, and optional for/backend", () => {
    expect(
      withExperienceParams("https://whoisben.dev", {
        theme: "dark",
        audienceId: "affirm-pba-growth",
        backend: "python",
        frontend: "next",
      }),
    ).toBe("https://whoisben.dev/?theme=dark&for=affirm-pba-growth&backend=python&frontend=next");
  });

  it("omits Go backend and invalid audience, and keeps an existing path", () => {
    expect(
      withExperienceParams("https://www.whoisben.dev/about", {
        theme: "light",
        audienceId: "bad id",
        backend: "go",
        frontend: "angular",
      }),
    ).toBe("https://www.whoisben.dev/about?theme=light&frontend=angular");
  });

  it("leaves non-whoisben URLs alone", () => {
    expect(
      withExperienceParams("https://fixture.example.invalid", {
        theme: "dark",
        frontend: "next",
      }),
    ).toBe("https://fixture.example.invalid");
  });

  it("returns blank or invalid base URLs unchanged", () => {
    expect(withExperienceParams("", { theme: "dark", frontend: "next" })).toBe("");
    expect(withExperienceParams("  ", { theme: "dark", frontend: "next" })).toBe("  ");
  });
});
