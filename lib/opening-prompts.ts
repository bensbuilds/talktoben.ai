// Split an audience opening message into prose and starter buttons.
import { replyPromptHeading, splitReplyPrompts } from "@/lib/reply-prompts";

/** Heading that marks role-specific questions in an audience opening message. */
export const openingPromptHeading = replyPromptHeading;

/**
 * Split an opening message into greeting prose and questions shown as buttons.
 * Questions are the bullet lines after a "Worth asking:" line. Common Markdown
 * wrappers around that heading still count. Any other message stays one block
 * with no prompts.
 */
export function splitOpeningPrompts(message: string): { body: string; prompts: string[] } {
  return splitReplyPrompts(message);
}
