import { describe, expect, it } from "vitest";
import { splitOpeningPrompts } from "@/lib/opening-prompts";

describe("splitOpeningPrompts", () => {
  it("leaves a greeting without a prompt heading unchanged", () => {
    expect(splitOpeningPrompts("  Hey — ask me anything.  ")).toEqual({
      body: "Hey — ask me anything.",
      prompts: [],
    });
  });

  it("turns Worth asking bullets into prompts and drops that list from the body", () => {
    const message = [
      "Hey — this view is tuned for Affirm.",
      "",
      "Worth asking:",
      "• How does your backend experience map?",
      "- Tell me about safe changes at scale.",
      "* Where does partner work overlap?",
      "not a question",
      "•   ",
    ].join("\n");

    expect(splitOpeningPrompts(message)).toEqual({
      body: "Hey — this view is tuned for Affirm.",
      prompts: [
        "How does your backend experience map?",
        "Tell me about safe changes at scale.",
        "Where does partner work overlap?",
      ],
    });
  });

  it("accepts a heading at the start and Windows newlines", () => {
    expect(splitOpeningPrompts("Worth asking:\r\n• First question?")).toEqual({
      body: "",
      prompts: ["First question?"],
    });
  });

  it("treats a Markdown-wrapped Worth asking line as the prompt heading", () => {
    expect(
      splitOpeningPrompts("Hey — tuned for Affirm.\n\n**Worth asking:**\n• How does this map?"),
    ).toEqual({
      body: "Hey — tuned for Affirm.",
      prompts: ["How does this map?"],
    });
  });
});
