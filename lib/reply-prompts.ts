/** Line that marks tappable follow-up questions in an assistant reply. */
export const replyPromptHeading = "Worth asking:";

const bulletLine = /^[•\-*]\s+(.+?)\s*$/u;

/** Options for {@link splitReplyPrompts}. */
export type SplitReplyPromptsOptions = {
  /**
   * While tokens are still arriving, drop a trailing line that is only the
   * start of "Worth asking:" so the heading does not flash in the answer.
   */
  streaming?: boolean;
};

/**
 * Split an assistant reply into prose and questions shown as buttons.
 * Questions are the bullet lines after a "Worth asking:" line. Any other
 * message stays one block with no prompts.
 */
export function splitReplyPrompts(
  message: string,
  options?: SplitReplyPromptsOptions,
): { body: string; prompts: string[] } {
  const lines = message.replace(/\r\n/g, "\n").split("\n");
  const headingIndex = lines.findIndex((line) => line.trim() === replyPromptHeading);
  if (headingIndex === -1) {
    return {
      body: options?.streaming ? withoutPartialHeading(lines) : message.trim(),
      prompts: [],
    };
  }

  const prompts: string[] = [];
  for (const line of lines.slice(headingIndex + 1)) {
    const match = bulletLine.exec(line);
    const question = match?.[1]?.trim();
    if (question) {
      prompts.push(question);
    }
  }

  const rawBody = lines.slice(0, headingIndex).join("\n");
  return {
    body: options?.streaming ? rawBody.trimEnd() : rawBody.trim(),
    prompts,
  };
}

function withoutPartialHeading(lines: string[]): string {
  const last = lines[lines.length - 1].trim();
  const isPartialHeading =
    last.length > 0 &&
    last.length < replyPromptHeading.length &&
    replyPromptHeading.startsWith(last);
  if (isPartialHeading) {
    return lines.slice(0, -1).join("\n").trimEnd();
  }
  return lines.join("\n");
}
