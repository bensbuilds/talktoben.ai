import { describe, expect, it } from "vitest";
import {
  prepareAssistantMarkdown,
  projectsMentionedInReply,
  type ProjectCard,
} from "@/lib/assistant-markdown";

const whoisben: ProjectCard = {
  id: "whoisben.dev",
  name: "whoisben.dev",
  url: "https://whoisben.dev",
  summary: "Portfolio site.",
};

const talktoben: ProjectCard = {
  id: "talktoben.ai",
  name: "talktoben.ai",
  url: "https://talktoben.ai/",
  summary: "This chat.",
};

describe("prepareAssistantMarkdown", () => {
  it("leaves plain prose unchanged", () => {
    expect(prepareAssistantMarkdown("Hello there.")).toBe("Hello there.");
  });

  it("linkifies a bare URL and keeps trailing punctuation outside the link", () => {
    expect(prepareAssistantMarkdown("See https://whoisben.dev.")).toBe(
      "See [https://whoisben.dev](https://whoisben.dev).",
    );
  });

  it("links the Under the Hood phrase", () => {
    expect(prepareAssistantMarkdown("Read Under the Hood today.")).toBe(
      "Read [Under the Hood](#under-the-hood) today.",
    );
  });

  it("does not linkify inside code, fences, or an existing link", () => {
    const source = [
      "Use `https://whoisben.dev` and [docs](https://talktoben.ai).",
      "```",
      "https://whoisben.dev",
      "Under the Hood",
      "```",
      "Then https://example.invalid",
    ].join("\n");
    const prepared = prepareAssistantMarkdown(source);
    expect(prepared).toContain("`https://whoisben.dev`");
    expect(prepared).toContain("[docs](https://talktoben.ai)");
    expect(prepared).toContain("```\nhttps://whoisben.dev\nUnder the Hood\n```");
    expect(prepared).toContain("[https://example.invalid](https://example.invalid)");
  });

  it("keeps an unclosed fence and an unclosed inline span literal", () => {
    expect(prepareAssistantMarkdown("```\nhttps://whoisben.dev")).toBe("```\nhttps://whoisben.dev");
    expect(prepareAssistantMarkdown("run `https://whoisben.dev")).toBe("run `https://whoisben.dev");
  });

  it("restores a protected span when the mask token is not a known block", () => {
    expect(prepareAssistantMarkdown("before \uE0009\uE001 after")).toBe(
      "before \uE0009\uE001 after",
    );
  });
});

describe("projectsMentionedInReply", () => {
  it("returns no cards when nothing matches", () => {
    expect(projectsMentionedInReply("No sites here.", [whoisben])).toEqual([]);
    expect(projectsMentionedInReply("See https://other.example.", [])).toEqual([]);
  });

  it("matches a project URL, a trailing slash, and a deeper path", () => {
    expect(
      projectsMentionedInReply("I built https://whoisben.dev/files/resume.pdf.", [whoisben]),
    ).toEqual([whoisben]);
    expect(projectsMentionedInReply("This chat is https://talktoben.ai.", [talktoben])).toEqual([
      talktoben,
    ]);
  });

  it("keeps profile order and skips repeats, http, and lookalike hosts", () => {
    const httpCard: ProjectCard = { ...whoisben, id: "http", url: "http://whoisben.dev" };
    const duplicate: ProjectCard = { ...whoisben, id: "again", url: "https://WhoIsBen.dev/" };
    const password: ProjectCard = {
      ...whoisben,
      id: "secret",
      url: "https://user:pass@whoisben.dev",
    };
    const empty: ProjectCard = { ...whoisben, id: "empty", url: "not a url" };
    expect(
      projectsMentionedInReply("https://whoisben.dev and https://talktoben.ai", [
        httpCard,
        password,
        empty,
        talktoben,
        whoisben,
        duplicate,
      ]),
    ).toEqual([talktoben, whoisben]);
    expect(projectsMentionedInReply("https://whoisben.dev.evil.com", [whoisben])).toEqual([]);
    expect(projectsMentionedInReply("http://whoisben.dev", [whoisben])).toEqual([]);
  });

  it("ignores a password-only URL on the project and in the reply", () => {
    const passwordOnly: ProjectCard = {
      ...whoisben,
      url: "https://:secret@whoisben.dev",
    };
    expect(projectsMentionedInReply("https://whoisben.dev", [passwordOnly])).toEqual([]);
    expect(projectsMentionedInReply("https://:secret@whoisben.dev", [whoisben])).toEqual([]);
  });
});
