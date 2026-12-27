// Phone checks for the static demo, run in CI by `npm run test:e2e` as the "mobile" project (a 360px wide
// touch screen, the narrowest common Android width). A phone browser widens the whole page to fit anything that
// overflows, which shrinks everything, so the first check is that the page stays the screen's width.
import { expect, test, type Page } from "@playwright/test";
import { playToTimesUp, pythonReady, showPanel } from "./interview.ts";

const WIDTH = 360;

async function fitsTheScreen(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width, "page is wider than the phone's screen").toBeLessThanOrEqual(WIDTH);
}

async function tallEnoughToTap(page: Page, name: RegExp) {
  const box = await page.getByRole("button", { name }).boundingBox();
  expect(box?.height ?? 0, `${name} is shorter than 44px`).toBeGreaterThanOrEqual(44);
}

test.beforeEach(async ({ page }) => {
  // Some progress, so the streak and level show at full width.
  await page.addInitScript(() => {
    const progress = { xp: 1236, streak: 16, days: {}, topics: {}, problems: {} };
    window.localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
  });
});

test("home fits a phone screen", async ({ page }) => {
  await page.goto("");
  await expect(page.locator(".problem").first()).toBeVisible();
  await fitsTheScreen(page);
  const start = await page.locator(".resume .btn.primary").boundingBox();
  expect((start?.x ?? 0) + (start?.width ?? 0)).toBeLessThanOrEqual(WIDTH);
});

test("a problem fits a phone screen and its buttons are easy to tap", async ({ page }) => {
  await page.goto("practice/work-queue/");
  await pythonReady(page);
  await fitsTheScreen(page);
  await tallEnoughToTap(page, /Interview mode/);
  await tallEnoughToTap(page, /Light mode/);
  await showPanel(page, "Code");
  await expect(page.locator(".monaco-editor").first()).toBeInViewport();
  await tallEnoughToTap(page, /Run tests/);
  await page.getByRole("button", { name: /Run tests/ }).click();
  // The first failure shows right under the code, and the rest are in Tests.
  await expect(page.locator(".result.fail").first()).toBeInViewport();
  await expect(page.locator(".result:visible")).toHaveCount(1);
  await fitsTheScreen(page);
  await showPanel(page, "Tests");
  await expect(page.locator(".result:visible")).not.toHaveCount(1);
  await tallEnoughToTap(page, /Your input/);
  await fitsTheScreen(page);
  await showPanel(page, "Coach");
  await tallEnoughToTap(page, /Nudge hint/);
  await fitsTheScreen(page);
});

test("a replay brings the coach's hint into view", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("practice/calm-stretch/?replay=1");
  await expect(page.locator(".bubble")).toHaveCount(1, { timeout: 90_000 });
  await expect(page.locator(".bubble").first()).toBeInViewport();
  await fitsTheScreen(page);
  // The controls stay put while the panel above them follows the replay.
  const controls = page.getByRole("region", { name: "Replay controls" });
  for (const name of [/Previous step/, /^Pause$/, /Next step/, /Exit replay/]) {
    await tallEnoughToTap(page, name);
    expect((await page.getByRole("button", { name }).boundingBox())?.width, `${name} is narrower than 44px`).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole("button", { name: "Pause" }).tap();
  await expect(controls).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Previous step" }).tap();
  await expect(page.locator(".replay-at")).toContainText("Run 2");
  await expect(page.locator(".monaco-editor:visible").first()).toBeInViewport();
  await expect(page.locator(".result.fail").first()).toBeInViewport();
  await expect(controls).toBeInViewport({ ratio: 1 });
  const line = (await page.getByRole("slider").boundingBox())!;
  await page.touchscreen.tap(line.x + line.width - 4, line.y + line.height / 2);
  await expect(page.locator(".replay-at")).toContainText("Run 4");
  await fitsTheScreen(page);
});

test("time's up brings the interview summary into view", async ({ page }) => {
  await playToTimesUp(page);
  await expect(page.getByRole("heading", { name: "Time's up" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "Close summary" })).toBeInViewport();
  await fitsTheScreen(page);
  await tallEnoughToTap(page, /Close summary/);
});
