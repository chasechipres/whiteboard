// Pictures of the built demo: `npm run screenshots`. The README's go to docs/, in both themes, with the replay video.
// Every other state worth a look before a merge goes to test-results/looks/ (uploaded by the screenshots workflow).
import { mkdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { minutesIn, playToTimesUp, pythonReady } from "./interview.ts";
import { ALMOST_PROGRESS, seed } from "./seed.ts";

const docs = join(import.meta.dirname, "..", "docs");
const looks = join(import.meta.dirname, "..", "test-results", "looks");
mkdirSync(join(docs, "screenshots"), { recursive: true });

const run = async (page: Page) => {
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.getByRole("button", { name: /Run tests/ })).toBeEnabled();
};

for (const theme of ["dark", "light"] as const) {
  const name = (picture: string) => join(docs, "screenshots", theme === "dark" ? `${picture}.png` : `${picture}-light.png`);
  const look = (picture: string) => join(looks, `${theme}-${picture}.png`);

  test(`${theme}: home`, async ({ page }) => {
    await seed(page, theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("");
    await expect(page.locator(".problem").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: name("home") });
    await page.screenshot({ path: look("home-full"), fullPage: true });
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.screenshot({ path: look("home-1024") });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("searchbox").fill("cache");
    await page.screenshot({ path: look("home-search") });
  });

  test(`${theme}: a failed test, with the coach's hints`, async ({ page }) => {
    await seed(page, theme, ALMOST_PROGRESS);
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.goto("practice/merge-windows/");
    await pythonReady(page);
    await run(page);
    await page.getByRole("button", { name: /Nudge hint/ }).click();
    await expect(page.locator(".bubble")).toHaveCount(1);
    await run(page);
    await page.getByRole("button", { name: /Concept hint/ }).click();
    await expect(page.locator(".bubble")).toHaveCount(2);
    await page.mouse.move(700, 450); // off the buttons
    await page.waitForTimeout(400);
    await page.screenshot({ path: name("practice") });
    for (const [width, height] of [[1280, 760], [1024, 768]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(300);
      await page.screenshot({ path: look(`practice-${width}`) });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "Your input" }).click();
    await page.getByRole("button", { name: /Run input/ }).click();
    await expect(page.locator(".own-input dd")).toHaveCount(1);
    await page.screenshot({ path: look("your-input") });
    await page.getByRole("button", { name: "Hide the problem" }).click();
    await page.getByRole("button", { name: "Hide the coach" }).click();
    await page.getByRole("separator", { name: "Tests panel size" }).press("Enter");
    await page.waitForTimeout(300);
    await page.screenshot({ path: look("folded") });
  });

  test(`${theme}: no page here`, async ({ page }) => {
    await seed(page, theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("practice/no-such-problem/");
    await page.screenshot({ path: look("no-page") });
    await page.setViewportSize({ width: 393, height: 852 });
    await page.screenshot({ path: look("no-page-phone") });
  });

  test(`${theme}: a build with parts, before anything runs`, async ({ page }) => {
    await seed(page, theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("practice/recent-cache/");
    await pythonReady(page);
    await page.screenshot({ path: look("parts") });
  });

  test(`${theme}: a replay, paused`, async ({ page }) => {
    await seed(page, theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("practice/merge-windows/?replay=1");
    await page.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("slider").press("End");
    await expect(page.getByRole("button", { name: "Tests 5/5" })).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: look("replay-end") });
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Previous step" }).click();
    await page.mouse.move(700, 300);
    await page.waitForTimeout(400);
    await page.screenshot({ path: look("replay") });
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: look("replay-1024") });
  });

  test(`${theme}: an interview running low, then its summary`, async ({ page }) => {
    await seed(page, theme, ALMOST_PROGRESS);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("practice/merge-windows/");
    await pythonReady(page);
    await minutesIn(page, 0);
    await page.getByRole("button", { name: "Interview mode" }).click();
    await run(page);
    await minutesIn(page, 41);
    await expect(page.getByRole("timer")).toHaveClass(/low/);
    await page.screenshot({ path: look("interview-low") });
    await playToTimesUp(page);
    await page.waitForTimeout(500);
    await page.screenshot({ path: name("interview") });
  });
}

test("first visit", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.screenshot({ path: join(looks, "dark-first-visit.png") });
});

test("solved", async ({ page }) => {
  test.setTimeout(120_000);
  await seed(page);
  await page.goto("practice/merge-windows/?replay=1");
  await expect(page.getByRole("button", { name: "Tests 5/5" })).toBeVisible({ timeout: 90_000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(looks, "dark-solved.png") });
});

test("replay video", async ({ browser }) => {
  test.setTimeout(150_000);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: join(docs, ".video"), size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  await seed(page);
  await page.goto("practice/merge-windows/");
  await pythonReady(page);
  await page.getByRole("button", { name: /Watch a replay/ }).click();
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible({ timeout: 90_000 });
  await page.waitForTimeout(2500);
  const video = page.video()!;
  await context.close();
  renameSync(await video.path(), join(docs, ".video", "replay.webm"));
});
