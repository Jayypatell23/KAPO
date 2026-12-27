import { expect, test } from "@playwright/test";

test.describe("KAPO! Smoke Tests", () => {
  test("landing page loads with key CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("The Sky Is")).toBeVisible();
    await expect(page.getByRole("button", { name: /Play Now/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Create Private Room/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Join Room/i })).toBeVisible();
  });

  test("secondary routes render cleanly", async ({ page }) => {
    for (const route of ["/how-to-play", "/profile", "/leaderboard", "/settings", "/privacy"]) {
      await page.goto(route);
      await expect(page.locator("body")).not.toBeEmpty();
    }
  });
});
