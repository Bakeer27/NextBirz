import { test, expect } from "@playwright/test";

test("home page renders project title", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("feature-based-example");
});
