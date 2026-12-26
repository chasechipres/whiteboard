// Captures the README's screenshots and the replay video from the built demo: `npm run screenshots`.
import { mkdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { playToTimesUp } from "./interview.ts";

const out = join(import.meta.dirname, "..", "docs");
mkdirSync(join(out, "screenshots"), { recursive: true });

/** A few days of practice, so the stats bar, skill tree and cards look lived in. */
async function seedProgress(page: Page) {
  await page.addInitScript(() => {
    const day = (n: number) => new Date(Date.now() - n * 86400000).toLocaleDateString("en-CA");
    const progress = {
      xp: 236,
      streak: 6,
      lastDay: day(1),
      days: { [day(1)]: 2, [day(2)]: 1, [day(3)]: 3 },
      topics: {
        hashing: { attempts: 3, hints: 1, solved: 3 },
        arrays: { attempts: 1, hints: 0, solved: 1 },
        intervals: { attempts: 1, hints: 3, solved: 1 },
        sorting: { attempts: 1, hints: 3, solved: 1 },
        design: { attempts: 2, hints: 1, solved: 2 },
      },
      problems: {
        "matching-orders": { partsDone: 1, hintLevels: [0], xpEarned: 30 },
        "merge-windows": { partsDone: 1, hintLevels: [3], xpEarned: 8 },
        "recent-cache": { partsDone: 2, hintLevels: [1, 0, 0], xpEarned: 36 },
      },
    };
    if (!localStorage.getItem("whiteboard-progress-v1")) localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
  });
}

test("home", async ({ page }) => {
  await seedProgress(page);
  await page.goto("");
  await expect(page.locator(".replay-card")).toHaveCount(3);
  await page.screenshot({ path: join(out, "screenshots", "home.png"), fullPage: true });
});

test("coach mid-session", async ({ page }) => {
  test.setTimeout(120_000);
  await seedProgress(page);
  await page.goto("practice/calm-stretch/?replay=1");
  // Stop once the coach has nudged on its own and given the concept hint.
  await expect(page.locator(".bubble")).toHaveCount(2, { timeout: 90_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, "screenshots", "coach.png") });
});

test("solved", async ({ page }) => {
  test.setTimeout(120_000);
  await seedProgress(page);
  await page.goto("practice/merge-windows/?replay=1");
  await expect(page.getByRole("button", { name: "Tests 5/5" })).toBeVisible({ timeout: 90_000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(out, "screenshots", "solved.png") });
});

test("interview summary", async ({ page }) => {
  await playToTimesUp(page);
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, "screenshots", "interview.png") });
});

test("replay video", async ({ browser }) => {
  test.setTimeout(150_000);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: join(out, ".video"), size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  await seedProgress(page);
  await page.goto("practice/merge-windows/");
  await expect(page.getByText("Python ready")).toBeVisible({ timeout: 60_000 });
  await page.getByRole("button", { name: /Watch a replay/ }).click();
  await expect(page.locator(".replay-pill")).toHaveText("Replay finished", { timeout: 90_000 });
  await page.waitForTimeout(2500);
  const video = page.video()!;
  await context.close();
  renameSync(await video.path(), join(out, ".video", "replay.webm"));
});
