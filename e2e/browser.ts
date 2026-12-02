import { test as base, expect } from "@playwright/test";

/**
 * Shared page setup. An uncaught page error fails the test after the scenario.
 * Reduced motion stays off: the server renders the typewriter caret, and forcing
 * reduced motion makes the client HTML disagree.
 */
export const test = base.extend({
  page: async ({ page }, run) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });
    await run(page);
    expect(pageErrors).toEqual([]);
  },
});

export { expect };
