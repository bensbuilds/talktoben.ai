import contract from "./fixture-profile.json";
import { expect, test } from "./browser";

test("shows the fixture opening and a streamed list with one project card", async ({ page }) => {
  await page.goto("/");

  const mentioned = contract.profile.projects[0];
  const hidden = contract.profile.projects[1];
  const cardName = `${mentioned.name}. ${mentioned.summary}`;

  await expect(page.getByText(contract.profile.openingMessage)).toBeVisible();
  await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled();
  await expect(page.getByRole("link", { name: cardName })).toHaveCount(0);

  await page.getByRole("textbox", { name: "Message" }).fill("Hello");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByText("Hello", { exact: true })).toBeVisible();
  const reply = page.getByRole("listitem").filter({ hasText: "Fixture reply." });
  const bullets = reply.getByRole("list").filter({ hasText: "TypeScript" }).getByRole("listitem");
  await expect(bullets).toHaveText(["TypeScript", "Go"]);

  const card = reply.getByRole("link", { name: cardName });
  await expect(card).toHaveCount(1);
  await expect(card).toHaveAttribute("href", mentioned.url);
  await expect(card).toHaveAttribute("target", "_blank");
  await expect(page.getByRole("link", { name: `${hidden.name}. ${hidden.summary}` })).toHaveCount(
    0,
  );

  const inline = reply.getByRole("link", { name: "cards.example.invalid", exact: true });
  await expect(inline).toHaveAttribute("href", mentioned.url);
  await expect(inline).toHaveAttribute("target", "_blank");

  await expect(page.getByText("Worth asking:")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "What was the scale of that work?" }),
  ).toBeVisible();
});

test("turns audience Worth asking lines into buttons and hides the tailored banner", async ({
  page,
}) => {
  await page.goto("/?for=affirm-pba-growth");

  await expect(page.getByText(/tuned for Affirm/)).toBeVisible();
  await expect(page.getByText(/Tailored for/)).toHaveCount(0);
  await expect(page.getByText("Worth asking:")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "How does this map to Affirm?" })).toBeVisible();

  await page.getByRole("button", { name: "How does this map to Affirm?" }).click();
  await expect(page.getByText("Fixture reply.", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "What was the scale of that work?" }),
  ).toBeVisible();
});

test("sends the message when Enter is pressed", async ({ page }) => {
  await page.goto("/");

  const message = page.getByRole("textbox", { name: "Message" });
  await message.fill("Hello from the keyboard");
  await message.press("Enter");

  await expect(page.getByText("Hello from the keyboard", { exact: true })).toBeVisible();
  await expect(page.getByText("Fixture reply.", { exact: true })).toBeVisible();
});

test("toggles the color theme from the header", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(contract.profile.openingMessage)).toBeVisible();

  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
});
