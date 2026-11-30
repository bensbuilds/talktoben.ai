import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("joins class names and skips falsy values", () => {
    expect(cn("a", false, undefined, "b")).toContain("a");
    expect(cn("a", false, undefined, "b")).toContain("b");
  });

  it("returns a string for empty input", () => {
    expect(typeof cn()).toBe("string");
  });
});
