/**
 * Prepare assistant Markdown and decide which profile project cards a reply mentions.
 * Code spans stay untouched so a partial SSE buffer is not linkified inside a fence.
 */

/** A public site card from `GET /api/profile`. */
export type ProjectCard = {
  id: string;
  name: string;
  url: string;
  summary: string;
};

const MASK_START = "\uE000";
const MASK_END = "\uE001";

/** Fenced code, inline code (including an unclosed span), and existing Markdown links. */
const PROTECTED = /```[\s\S]*?```|```[\s\S]*$|`[^`\n]*`|`[^`\n]*$|\[[^\]\n]*\]\([^)\n]*\)/g;

const BARE_URL = /https?:\/\/[^\s<>\]]+/g;
const TRAILING_PUNCTUATION = /[),.;:!?]+$/u;

/**
 * Turn bare http(s) URLs and the words "Under the Hood" into Markdown links.
 * Existing links and code are preserved.
 */
export function prepareAssistantMarkdown(text: string): string {
  const blocks: string[] = [];
  const masked = text.replace(PROTECTED, (match) => {
    const token = `${MASK_START}${blocks.length}${MASK_END}`;
    blocks.push(match);
    return token;
  });
  const linked = linkifyBareUrls(masked).replace(
    /\bUnder the Hood\b/g,
    "[Under the Hood](#under-the-hood)",
  );
  return linked.replace(
    new RegExp(`${MASK_START}(\\d+)${MASK_END}`, "g"),
    (_match, index: string) => blocks[Number(index)] ?? _match,
  );
}

/**
 * Profile cards whose URL appears in `text`, in profile order.
 * A card matches its own URL or a deeper path on that same https host.
 * Repeated and non-https entries are skipped.
 */
export function projectsMentionedInReply(
  text: string,
  projects: readonly ProjectCard[],
): ProjectCard[] {
  const mentioned: ProjectCard[] = [];
  const seen = new Set<string>();
  for (const project of projects) {
    const want = canonicalHttps(project.url);
    if (!want || seen.has(want)) {
      continue;
    }
    if (replyHasUrl(text, want)) {
      seen.add(want);
      mentioned.push(project);
    }
  }
  return mentioned;
}

function linkifyBareUrls(text: string): string {
  return text.replace(BARE_URL, (raw) => {
    const trimmed = raw.replace(TRAILING_PUNCTUATION, "");
    const trailing = raw.slice(trimmed.length);
    return `[${trimmed}](${trimmed})${trailing}`;
  });
}

function canonicalHttps(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "") {
    return null;
  }
  return `${url.host.toLowerCase()}${url.pathname.replace(/\/+$/, "")}`;
}

function replyHasUrl(text: string, want: string): boolean {
  for (const match of text.matchAll(BARE_URL)) {
    const got = canonicalHttps(match[0].replace(TRAILING_PUNCTUATION, ""));
    if (!got) {
      continue;
    }
    if (got === want || got.startsWith(`${want}/`)) {
      return true;
    }
  }
  return false;
}
