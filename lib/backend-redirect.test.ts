import { describe, expect, it } from "vitest";
import { backendRedirectUrl } from "@/lib/backend-redirect";

describe("backendRedirectUrl", () => {
  it("returns null when the query is already canonical", () => {
    expect(
      backendRedirectUrl({
        search: "",
        href: "https://talktoben.ai/",
      }),
    ).toBeNull();
    expect(
      backendRedirectUrl({
        search: "?backend=python&for=seesaw",
        href: "https://talktoben.ai/?backend=python&for=seesaw",
      }),
    ).toBeNull();
    expect(
      backendRedirectUrl({
        search: "?backend=rust",
        href: "http://localhost:3000/?backend=rust",
      }),
    ).toBeNull();
  });

  it("drops a Go selector", () => {
    expect(
      backendRedirectUrl({
        search: "?backend=go",
        href: "https://talktoben.ai/?backend=go",
      }),
    ).toBe("https://talktoben.ai/");
  });
});
