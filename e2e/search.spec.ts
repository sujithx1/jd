import { test, expect } from "@playwright/test";

test("home page loads and search redirects to results", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Find Your Next Job" })).toBeVisible();

  await page.getByPlaceholder("Search jobs").fill("Node.js");
  await page.getByRole("button", { name: "Search Jobs" }).click();

  await expect(page).toHaveURL(/\/search/);
  await expect(page.getByText(/Jobs for/)).toBeVisible({ timeout: 15000 });
});

test("job apply link opens external URL", async ({ page, context }) => {
  await page.goto("/search?q=developer");
  await page.waitForSelector("article", { timeout: 15000 });

  const applyLink = page.getByRole("link", { name: "Apply" }).first();
  await expect(applyLink).toHaveAttribute("href", /^https?:\/\//);
  await expect(applyLink).toHaveAttribute("target", "_blank");
});
