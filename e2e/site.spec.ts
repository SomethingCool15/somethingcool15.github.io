import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("home", () => {
  test("loads without console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("I find the bug");
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("has no serious accessibility violations", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    // @axe-core/playwright ships its own playwright-core types; the runtime Page is compatible.
    const { violations } = await new AxeBuilder({ page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"] }).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });

  test("does not scroll horizontally", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("every nav link lands on a section", async ({ page, isMobile }) => {
    test.skip(!!isMobile, "section links are hidden on mobile; the command palette covers them");
    await page.goto("/");
    for (const name of ["Work", "Experience", "Side quest", "Proof", "Contact"]) {
      const href = await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name }).getAttribute("href");
      await expect(page.locator(href!)).toBeAttached();
    }
  });
});

test.describe("test this page", () => {
  test("all in-page checks pass, then sabotage is caught and restored", async ({ page }) => {
    await page.goto("/");
    await page.locator("#tests").scrollIntoViewIfNeeded();
    await expect(page.getByText(/^10 passed/)).toBeVisible({ timeout: 10_000 });
    await expect(page.locator("header").getByText("10/10 checks green")).toBeVisible();

    await page.getByRole("switch", { name: /Mute the contrast/ }).click();
    await expect(page.getByText("body text contrast is at least 4.5:1").locator("..")).toContainText("Received");
    await expect(page.locator("header").getByText(/1 check failing/)).toBeVisible();

    await page.getByRole("switch", { name: /Overflow the page/ }).click();
    await expect(page.locator("header").getByText(/2 checks failing/)).toBeVisible();

    await page.getByRole("button", { name: "Restore everything" }).click();
    await expect(page.getByText(/^10 passed/)).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-sabotage", /contrast/);
  });
});

test.describe("command palette", () => {
  test("opens with the keyboard and jumps to a section", async ({ page, isMobile }) => {
    test.skip(!!isMobile, "keyboard shortcut");
    await page.goto("/");
    await page.keyboard.press("ControlOrMeta+k");
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("combobox").fill("ninja");
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(page.locator("#ninja")).toBeInViewport();
  });

  test("opens from the nav button on touch devices", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /open command palette/ }).click();
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("canvases still render a static frame and checks pass", async ({ page }) => {
    await page.goto("/");
    await page.locator("#tests").scrollIntoViewIfNeeded();
    await expect(page.getByText(/^10 passed/)).toBeVisible({ timeout: 10_000 });
  });
});

test("the CRT lab is reachable", async ({ page }) => {
  const res = await page.goto("/lab/crt/");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "← back to the site" })).toBeVisible();
});
