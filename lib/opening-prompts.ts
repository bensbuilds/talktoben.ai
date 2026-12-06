/** Heading that marks role-specific questions in an audience opening message. */
export const openingPromptHeading = "Worth asking:";

const bulletLine = /^[•\-*]\s+(.+?)\s*$/u;

/**
 * Split an opening message into greeting prose and questions shown as buttons.
 * Questions are the bullet lines after a "Worth asking:" line. Any other message
 * stays one block with no prompts.
 */
export function splitOpeningPrompts(message: string): { body: string; prompts: string[] } {
  const lines = message.replace(/\r\n/g, "\n").split("\n");
  const headingIndex = lines.findIndex((line) => line.trim() === openingPromptHeading);
  if (headingIndex === -1) {
    return { body: message.trim(), prompts: [] };
  }

  const prompts: string[] = [];
  for (const line of lines.slice(headingIndex + 1)) {
    const match = bulletLine.exec(line);
    const question = match?.[1]?.trim();
    if (question) {
      prompts.push(question);
    }
  }

  return {
    body: lines.slice(0, headingIndex).join("\n").trim(),
    prompts,
  };
}
