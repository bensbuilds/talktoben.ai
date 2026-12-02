import { afterEach, describe, expect, it, vi } from "vitest";
import { langRedirectUrl } from "@/lib/lang-redirect";

describe("langRedirectUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns null when lang is missing or unknown", () => {
    expect(
      langRedirectUrl({
        search: "",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/",
      }),
    ).toBeNull();
    expect(
      langRedirectUrl({
        search: "?lang=rust",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/",
      }),
    ).toBeNull();
  });

  it("returns null on non-production hosts", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    expect(
      langRedirectUrl({
        search: "?lang=python",
        hostHeader: "localhost:3000",
        href: "http://localhost:3000/?lang=python",
      }),
    ).toBeNull();
  });

  it("returns null when already on the matching twin", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    expect(
      langRedirectUrl({
        search: "?lang=python",
        hostHeader: "python.talktoben.ai",
        href: "https://python.talktoben.ai/embed?lang=python",
      }),
    ).toBeNull();
    expect(
      langRedirectUrl({
        search: "?lang=go",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/?lang=go",
      }),
    ).toBeNull();
  });

  it("redirects Go host to the Python twin", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    expect(
      langRedirectUrl({
        search: "?lang=python&for=seesaw",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/embed?lang=python&for=seesaw",
      }),
    ).toBe("https://python.talktoben.ai/embed?lang=python&for=seesaw");
  });

  it("redirects Python host to the Go twin and clears an explicit port", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "https://api.python.talktoben.ai");
    expect(
      langRedirectUrl({
        search: "lang=go",
        hostHeader: "python.talktoben.ai:443",
        href: "https://python.talktoben.ai:443/?lang=go",
      }),
    ).toBe("https://talktoben.ai/?lang=go");
  });

  it("stays put when Python is requested but the Python API URL is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(
      langRedirectUrl({
        search: "?lang=python",
        hostHeader: "talktoben.ai",
        href: "https://talktoben.ai/?lang=python",
      }),
    ).toBeNull();
  });
});
