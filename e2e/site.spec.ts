import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The technique card's clip lives on a third-party host. Tests never depend on someone else's server:
// requests there get an empty answer, so a slow or blocked CDN can't make a run flaky.
test.beforeEach(async ({ page }) => {
  await page.route(/res\.cloudinary\.com/, (route) => route.fulfill({ status: 204, body: "" }));
});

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

  test("runs the game's tests window from the keyboard", async ({ page, isMobile }) => {
    test.skip(!!isMobile, "keyboard shortcut");
    await page.goto("/");
    await page.keyboard.press("ControlOrMeta+k");
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await dialog.getByRole("combobox").fill("game's tests");
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(page.locator("#game-tests")).toBeInViewport();
    await expect(page.locator("#game-tests").getByText(/^41 tests, 519 checks: 519 passed, 0 failed/)).toBeVisible({ timeout: 15_000 });
  });

  test("opens from the nav button on touch devices", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /open command palette/ }).click();
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
  });
});

test.describe("the game's tests window", () => {
  const SUMMARY = (passed: number, failed: number) => new RegExp(`^41 tests, 519 checks: ${passed} passed, ${failed} failed`);

  test("replays the recorded run, catches a broken rule and restores it", async ({ page }) => {
    await page.goto("/");
    const win = page.locator("#game-tests");
    await win.scrollIntoViewIfNeeded();
    await expect(win.getByText(SUMMARY(519, 0))).toBeVisible({ timeout: 15_000 });
    await expect(win.getByText("All checks passed.")).toBeVisible();

    await win.getByRole("switch", { name: /Unseal the tongue/ }).click();
    await expect(win.getByText(SUMMARY(512, 7))).toBeVisible({ timeout: 15_000 });
    await expect(win.getByText("FAIL fuuin_seals: a sealed word in quotes stops a roleplay post")).toBeVisible();
    await expect(win.getByRole("switch", { name: /Unseal the tongue/ })).toHaveAttribute("aria-checked", "true");

    // one break at a time: picking another one lets the first go
    await win.getByRole("switch", { name: /Uncap the action log/ }).click();
    await expect(win.getByText(SUMMARY(517, 2))).toBeVisible({ timeout: 15_000 });
    await expect(win.getByRole("switch", { name: /Unseal the tongue/ })).toHaveAttribute("aria-checked", "false");
    await expect(win.getByText(/^FAIL action_log_cap:/).first()).toBeVisible();

    await win.getByRole("button", { name: "Restore the code" }).click();
    await expect(win.getByText(SUMMARY(519, 0))).toBeVisible({ timeout: 15_000 });
    await expect(win.getByText(/^FAIL /)).toHaveCount(0);
  });

  test("the log keeps its size while rows stream in (no layout shift)", async ({ page }) => {
    await page.goto("/");
    const log = page.locator("#game-tests").getByRole("group", { name: "Test results of the game" });
    await log.scrollIntoViewIfNeeded();
    const before = await log.evaluate((el) => Math.round(el.getBoundingClientRect().height));
    await expect(page.locator("#game-tests").getByText(SUMMARY(519, 0))).toBeVisible({ timeout: 15_000 });
    expect(await log.evaluate((el) => Math.round(el.getBoundingClientRect().height))).toBe(before);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("canvases still render a static frame and checks pass", async ({ page }) => {
    await page.goto("/");
    await page.locator("#tests").scrollIntoViewIfNeeded();
    await expect(page.getByText(/^10 passed/)).toBeVisible({ timeout: 10_000 });
  });

  test("the game's tests window shows the whole run at once", async ({ page }) => {
    await page.goto("/");
    await page.locator("#game-tests").scrollIntoViewIfNeeded();
    await expect(page.locator("#game-tests").getByText(/^41 tests, 519 checks: 519 passed, 0 failed/)).toBeVisible({ timeout: 5_000 });
  });
});

test("the CRT lab is reachable", async ({ page }) => {
  const res = await page.goto("/lab/crt/");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("link", { name: "← back to the site" })).toBeVisible();
});

test.describe("your ninja chapter playground", () => {
  type CardData = Record<string, unknown> & { style?: { fx?: string } };
  // The frame may still be loading the game's scripts, so this returns null until the card has data.
  // It must not throw: expect.poll retries a wrong value, not an exception.
  const cardData = (frame: import("@playwright/test").Locator) =>
    frame.evaluate((f: HTMLIFrameElement) => ((f.contentWindow as unknown as { DATA?: CardData } | null)?.DATA ?? null) as CardData | null);

  test("the three real game cards render from the game's own scripts", async ({ page }) => {
    await page.goto("/");
    const panel = page.locator("#panel-cards");
    await panel.scrollIntoViewIfNeeded();
    const frames = panel.locator("iframe");
    await expect(frames).toHaveCount(3);
    for (const [i, name] of ["Katon: Gouka Mekkyaku", "Yasiu", "Mastery of Body"].entries()) {
      const canvas = panel.frameLocator("iframe").nth(i).locator("canvas#card");
      await expect(canvas).toBeVisible();
      await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(200);
      await expect.poll(async () => (await cardData(frames.nth(i)))?.name).toBe(name);
    }
    // each frame is resized to its card, so nothing is cut off or left empty
    await expect.poll(() => frames.nth(2).evaluate((f) => f.getBoundingClientRect().height)).toBeLessThan(400);
  });

  test("card frames keep their size through tab switches (no layout shift)", async ({ page }) => {
    await page.goto("/");
    const ninja = page.locator("#ninja");
    const boxes = page.locator("#panel-cards iframe");
    await boxes.first().scrollIntoViewIfNeeded();
    const heights = () => boxes.evaluateAll((fs) => fs.map((f) => Math.round(f.parentElement!.getBoundingClientRect().height)));
    await expect.poll(async () => (await heights()).every((h) => h > 200)).toBe(true);
    const before = await heights();
    await ninja.getByRole("tab", { name: /Perk tree/ }).click();
    await page.waitForTimeout(800); // long enough for a hidden frame to (wrongly) report a size
    await ninja.getByRole("tab", { name: /The real cards/ }).click();
    expect(await heights()).toEqual(before);          // straight away...
    await page.waitForTimeout(1500);
    expect(await heights()).toEqual(before);          // ...and after the cards have resumed
  });

  test("a card's animation pauses while it can't be seen, and resumes", async ({ page }) => {
    await page.goto("/");
    const shinobi = page.locator("#panel-cards iframe").nth(1);
    const motion = () => shinobi.evaluate(async (f: HTMLIFrameElement) => {
      // -1 until the lazily loaded frame has drawn its card: a poll retries a value, never an exception
      const c = f.contentDocument?.getElementById("card") as HTMLCanvasElement | null;
      if (!c || !c.style.height) return -1;
      const grab = () => c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      const a = grab(); await new Promise((r) => setTimeout(r, 500)); const b = grab();
      let diff = 0; for (let i = 0; i < a.length; i += 16) diff += Math.abs(a[i] - b[i]);
      return diff;
    });
    await shinobi.scrollIntoViewIfNeeded();
    await expect.poll(motion).toBeGreaterThan(0);           // the holo card animates on screen
    await page.locator("#toolkit").scrollIntoViewIfNeeded();
    await expect.poll(motion).toBe(0);                      // frozen off screen: no CPU spent on it
    await shinobi.scrollIntoViewIfNeeded();
    await expect.poll(motion).toBeGreaterThan(0);           // and it carries on when it's back
  });

  test("the technique clip has a play button whenever it is paused", async ({ page }) => {
    // a tiny local clip stands in for the third-party host (registered last, so it wins over the stub)
    await page.route(/res\.cloudinary\.com/, (route) => route.fulfill({ status: 200, contentType: "video/webm", path: "e2e/fixtures/clip.webm" }));
    await page.goto("/");
    await page.locator("#panel-cards").scrollIntoViewIfNeeded();
    const card = page.frameLocator("#panel-cards iframe").first();
    const video = card.locator("video"), play = card.getByRole("button", { name: "Play the technique clip" });
    await expect(video).toBeAttached();
    // a browser may block the game's unmuted autoplay; whichever happened, a paused clip shows the button
    await video.evaluate((v: HTMLVideoElement) => v.pause());
    await expect(play).toBeVisible();
    await play.click();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
    await expect(play).toBeHidden();
    await video.click(); // the game's own click-to-pause
    await expect(play).toBeVisible();
  });

  test("the card builder redraws the real card live", async ({ page }) => {
    await page.goto("/");
    const ninja = page.locator("#ninja");
    await ninja.getByRole("tab", { name: /Card builder/ }).click();
    const frame = page.locator("#panel-builder iframe");
    await page.locator("#b-name").fill("Raiton: Portfolio no Jutsu");
    await page.locator("#b-rank").selectOption("A");
    await page.locator("#b-el").selectOption("Raiton");
    await expect.poll(async () => (await cardData(frame))?.name).toBe("Raiton: Portfolio no Jutsu");
    await expect.poll(async () => cardData(frame)).toMatchObject({ rank: "A", element: "Raiton", accentColor: "#F1C40F" });

    await page.locator("#b-vid").fill("javascript:alert(1)");
    await expect(ninja.getByText(/only accepts a plain http\(s\) link/)).toBeVisible();
    await expect.poll(async () => (await cardData(frame))?.videoUrl).toBe("");

    await ninja.getByRole("button", { name: "Perk", exact: true }).click();
    await page.locator("#p-name").fill("Iron Will");
    await expect.poll(async () => (await cardData(page.locator("#panel-builder iframe")))?.name).toBe("Iron Will");
  });

  test("the S-rank Shinobi card unlocks holo, and dropping the grade locks it again", async ({ page }) => {
    await page.goto("/");
    const ninja = page.locator("#ninja");
    await ninja.getByRole("tab", { name: /Shinobi card/ }).click();
    const frame = page.locator("#panel-card iframe");
    await expect(ninja.getByTestId("grade")).toHaveText("S");
    await expect(ninja.getByRole("button", { name: "Holo sheen" })).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => (await cardData(frame))?.style?.fx).toBe("holo");

    await ninja.getByRole("button", { name: "Jounin", exact: true }).click();
    await expect(ninja.getByTestId("grade")).toHaveText("B+");
    await expect(ninja.getByRole("button", { name: /Holo sheen/ })).toBeDisabled();
    await expect.poll(async () => (await cardData(frame))?.style?.fx).toBe("glint");
    await expect.poll(async () => (await cardData(frame))?.grade).toBe("B+");
  });

  test("stat buttons respect both of the game's caps", async ({ page }) => {
    await page.goto("/");
    const ninja = page.locator("#ninja");
    await ninja.getByRole("tab", { name: /Shinobi card/ }).click();
    // The Chunin preset has spent all 134 points of its cap, with Strength at 30.
    await ninja.getByRole("button", { name: "Chunin", exact: true }).click();
    const raise = ninja.getByRole("button", { name: "Raise Strength" });
    await expect(ninja.getByTestId("stat-strength")).toHaveText("30");
    await expect(raise).toBeDisabled(); // cap 1: the total is spent

    // Free 5 points, then raise Strength to the per-stat cap, round(134 / 4) = 34.
    const lower = ninja.getByRole("button", { name: "Lower Agility" });
    for (let i = 0; i < 5; i++) await lower.click();
    for (let i = 0; i < 4; i++) await raise.click();
    await expect(ninja.getByTestId("stat-strength")).toHaveText("34");
    await expect(raise).toBeDisabled(); // cap 2: one stat may not pass a quarter of the cap, though a point is left
    await expect(ninja.getByText("133 of 134 points spent")).toBeVisible();
  });

  test("perk tree: elemental price doubles and Inner Gates locks out", async ({ page }) => {
    await page.goto("/");
    const ninja = page.locator("#ninja");
    await ninja.getByRole("tab", { name: /Perk tree/ }).click();
    for (const name of ["Chakra Control I", "Katon Training"]) {
      await ninja.getByRole("button", { name: new RegExp(`^${name}:`) }).click();
      await ninja.getByRole("button", { name: /^Buy for/ }).click();
    }
    await expect(ninja.getByTestId("pp")).toHaveText("24");
    await ninja.getByRole("button", { name: /^Fuuton Training:/ }).click();
    await expect(ninja.getByTestId("cost")).toHaveText("8 PP");
    await ninja.getByRole("button", { name: /^Body Conditioning:/ }).click();
    await ninja.getByRole("button", { name: /^Buy for/ }).click();
    await ninja.getByRole("button", { name: /^Inner Gates:/ }).click();
    await expect(ninja.getByText("You already own Katon Training.")).toBeVisible();
    await ninja.getByRole("button", { name: "Undo" }).click();
    await expect(ninja.getByTestId("pp")).toHaveText("24");
  });
});
