import { describe, expect, it } from "vitest";
import { backendRedirectUrl } from "@/lib/backend-redirect";

describe("backendRedirectUrl", () => {
  it("returns null when the query is already canonical", () => {
    expect(
      backendRedirectUrl({
        search: "",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/",
      }),
    ).toBeNull();
    expect(
      backendRedirectUrl({
        search: "?backend=python&for=seesaw",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/?backend=python&for=seesaw",
      }),
    ).toBeNull();
    expect(
      backendRedirectUrl({
        search: "?backend=rust",
        hostHeader: "localhost:3000",
        href: "http://localhost:3000/?backend=rust",
      }),
    ).toBeNull();
  });

  it("drops a Go selector", () => {
    expect(
      backendRedirectUrl({
        search: "?backend=go",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/?backend=go",
      }),
    ).toBe("https://talktoben.ai/");
  });

  it("sends the legacy Python host to the apex", () => {
    expect(
      backendRedirectUrl({
        search: "",
        hostHeader: "python.talktoben.ai",
        href: "https://python.talktoben.ai/embed",
      }),
    ).toBe("https://talktoben.ai/embed?backend=python");
    expect(
      backendRedirectUrl({
        search: "?backend=go",
        hostHeader: "python.talktoben.ai:443",
        href: "https://python.talktoben.ai:443/?backend=go",
      }),
    ).toBe("https://talktoben.ai/");
  });
});
