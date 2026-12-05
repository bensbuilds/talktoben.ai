import { describe, expect, it } from "vitest";
import { langRedirectUrl } from "@/lib/lang-redirect";

describe("langRedirectUrl", () => {
  it("returns null when the query is already canonical", () => {
    expect(
      langRedirectUrl({
        search: "",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/",
      }),
    ).toBeNull();
    expect(
      langRedirectUrl({
        search: "?backend=python&for=seesaw",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/?backend=python&for=seesaw",
      }),
    ).toBeNull();
    expect(
      langRedirectUrl({
        search: "?backend=rust",
        hostHeader: "localhost:3000",
        href: "http://localhost:3000/?backend=rust",
      }),
    ).toBeNull();
  });

  it("rewrites ?lang= to ?backend= without leaving a local host", () => {
    expect(
      langRedirectUrl({
        search: "?lang=python",
        hostHeader: "localhost:3000",
        href: "http://localhost:3000/?lang=python",
      }),
    ).toBe("http://localhost:3000/?backend=python");
  });

  it("rewrites the apex onto ?backend=python and keeps the path", () => {
    expect(
      langRedirectUrl({
        search: "?lang=python&for=seesaw",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/embed?lang=python&for=seesaw",
      }),
    ).toBe("https://talktoben.ai/embed?for=seesaw&backend=python");
  });

  it("drops a Go selector", () => {
    expect(
      langRedirectUrl({
        search: "?lang=go",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/?lang=go",
      }),
    ).toBe("https://talktoben.ai/");
    expect(
      langRedirectUrl({
        search: "?backend=go",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/?backend=go",
      }),
    ).toBe("https://talktoben.ai/");
  });

  it("sends the legacy Python host to the apex", () => {
    expect(
      langRedirectUrl({
        search: "",
        hostHeader: "python.talktoben.ai",
        href: "https://python.talktoben.ai/embed",
      }),
    ).toBe("https://talktoben.ai/embed?backend=python");
    expect(
      langRedirectUrl({
        search: "lang=go",
        hostHeader: "python.talktoben.ai:443",
        href: "https://python.talktoben.ai:443/?lang=go",
      }),
    ).toBe("https://talktoben.ai/");
  });

  it("lets ?backend= win over ?lang=", () => {
    expect(
      langRedirectUrl({
        search: "?backend=python&lang=go",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/?backend=python&lang=go",
      }),
    ).toBe("https://talktoben.ai/?backend=python");
  });
});
