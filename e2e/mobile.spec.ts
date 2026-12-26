// Phone checks for the static demo, run in CI by `npm run test:e2e` as the "mobile" project (a 360px wide
// touch screen, the narrowest common Android width). A phone browser widens the whole page to fit anything that
// overflows, which shrinks everything, so the first check is that the page stays the screen's width.
import { expect, test, type Page } from "@playwright/test";
import { playToTimesUp } from "./interview.ts";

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
  // Some progress, so the top bar shows its streak, level and XP chips at full width.
  await page.addInitScript(() => {
    const progress = { xp: 1236, streak: 16, days: {}, topics: {}, problems: {} };
    window.localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
  });
});

test("home fits a phone screen", async ({ page }) => {
  await page.goto("");
  await expect(page.locator(".replay-card")).toHaveCount(3);
  await fitsTheScreen(page);
  const start = await page.locator(".hero .btn").boundingBox();
  expect((start?.x ?? 0) + (start?.width ?? 0)).toBeLessThanOrEqual(WIDTH);
});

test("a problem fits a phone screen and its buttons are easy to tap", async ({ page }) => {
  await page.goto("practice/work-queue/");
  await expect(page.getByText("Python ready")).toBeVisible({ timeout: 60_000 });
  await fitsTheScreen(page);
  await tallEnoughToTap(page, /Run tests/);
  await tallEnoughToTap(page, /Interview mode/);
  await tallEnoughToTap(page, /Hint: Nudge/);
});

test("a replay brings the coach's hint into view", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("practice/calm-stretch/?replay=1");
  await expect(page.locator(".bubble")).toHaveCount(1, { timeout: 90_000 });
  await expect(page.locator(".bubble").first()).toBeInViewport();
  await fitsTheScreen(page);
});

test("time's up brings the interview summary into view", async ({ page }) => {
  await playToTimesUp(page);
  await expect(page.getByRole("heading", { name: "Time's up" })).toBeInViewport();
  await expect(page.getByRole("button", { name: "Close summary" })).toBeInViewport();
  await fitsTheScreen(page);
  await tallEnoughToTap(page, /Close summary/);
});
