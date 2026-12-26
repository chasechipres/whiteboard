import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

const START = new Date("2026-01-05T10:00:00").getTime();
/** Moves the page's clock to this many minutes into the interview. Its timers keep running. */
export const minutesIn = (page: Page, minutes: number) => page.clock.setFixedTime(START + minutes * 60_000);

/** Runs the tests and waits for the next part to open. */
async function passPart(page: Page, minutes: number, open: number) {
  await minutesIn(page, minutes);
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.locator(".part.done")).toHaveCount(open);
}

/** Plays an interview on the config store until the time is up, with two of its three parts passed. */
export async function playToTimesUp(page: Page) {
  const solution = readFileSync(join(import.meta.dirname, "..", "solutions", "config-store.py"), "utf8");
  await page.addInitScript((code) => {
    const progress = { xp: 236, streak: 6, days: {}, topics: {}, problems: { "config-store": { partsDone: 0, hintLevels: [0, 0, 0], xpEarned: 0, code } } };
    window.localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
  }, solution);
  await page.goto("practice/config-store/");
  await expect(page.getByText("Python ready")).toBeVisible({ timeout: 60_000 });
  await minutesIn(page, 0);
  await page.getByRole("button", { name: "Interview mode" }).click();
  await expect(page.getByRole("button", { name: "Interview mode 45:00" })).toBeVisible();
  await expect(page.locator(".coach")).toHaveCount(0);
  await passPart(page, 12, 1);
  await passPart(page, 31, 2);
  await minutesIn(page, 40);
  await expect(page.getByText("5 minutes left")).toBeAttached();
  await minutesIn(page, 45);
  await expect(page.getByRole("heading", { name: "Time's up" })).toBeVisible();
  await expect(page.locator(".toast")).toHaveCount(0);
}
