import { test, expect } from "@playwright/test";

// The technique card's clip lives on a third-party host. Tests never depend on someone else's server:
// requests there get an empty answer, so a slow or blocked CDN can't make a run flaky.
test.beforeEach(async ({ page }) => {
  await page.route(/res\.cloudinary\.com/, (route) => route.fulfill({ status: 204, body: "" }));
});

// Hydration mismatches are only reported by the development build, so this
// spec runs against `next dev` (see the "dev" project in playwright.config.ts).
test("hydrates without mismatches or console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500); // let React finish hydrating and report
  expect(errors).toEqual([]);
});

test("scrolling and interacting raises no React warnings", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && problems.push(`${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto("/");
  for (let y = 0; y < 12; y++) { await page.mouse.wheel(0, 800); await page.waitForTimeout(150); }
  await page.getByRole("switch", { name: /Mute the contrast/ }).click();
  await page.getByRole("switch", { name: /Overflow the page/ }).click();
  await page.getByRole("button", { name: "Restore everything" }).click();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox", { name: "Search commands" }).fill("experience");
  await page.keyboard.press("Enter");
  await page.locator("#experience details summary").first().click();
  await page.waitForTimeout(800);
  expect(problems.filter((p) => !/Download the React DevTools/.test(p))).toEqual([]);
});
