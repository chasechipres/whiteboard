import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { getProblem, PROBLEMS } from "../lib/problems/index.ts";
import { minutesIn, playToTimesUp } from "./interview.ts";

/** Opens a problem with this code already in the editor, the way saved progress restores it. */
async function openWithCode(page: Page, id: string, code: string) {
  const parts = getProblem(id)!.parts.length;
  await page.addInitScript(
    ([id, code, parts]) => {
      const progress = { xp: 0, streak: 0, days: {}, topics: {}, problems: { [id]: { partsDone: 0, hintLevels: Array(parts).fill(0), xpEarned: 0, code } } };
      window.localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
    },
    [id, code, parts] as const,
  );
  await page.goto(`practice/${id}/`);
  await expect(page.getByText("Python ready")).toBeVisible({ timeout: 60_000 });
}

test("home lists the problems and says it's a demo", async ({ page }) => {
  await page.goto("");
  await expect(page.getByRole("note")).toContainText("Demo");
  await expect(page.locator(".card.problem:not(.replay-card)")).toHaveCount(PROBLEMS.length);
  await expect(page.locator(".replay-card")).toHaveCount(3);
});

test("a reference solution passes in the browser", async ({ page }) => {
  const solution = readFileSync(join(import.meta.dirname, "..", "solutions", "merge-windows.py"), "utf8");
  await openWithCode(page, "merge-windows", solution);
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.getByRole("button", { name: "Tests 5/5" })).toBeVisible();
  await expect(page.locator(".toast")).toContainText("Solved!");
});

test("says when Python can't load, and Try again loads it", async ({ page }) => {
  // The first worker asks for a file that isn't there, as if the connection dropped.
  await page.addInitScript(() => {
    const Real = window.Worker;
    let broken = true;
    window.Worker = class extends Real {
      constructor(url: string | URL, options?: WorkerOptions) {
        const python = String(url).endsWith("py-worker.js");
        super(python && broken ? `${url}.missing` : url, options);
        if (python) broken = false;
      }
    };
  });
  await page.goto("practice/merge-windows/");
  await expect(page.locator(".editor-head")).toContainText("Python isn't running");
  await expect(page.locator(".results .fail")).toContainText("Check your connection");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Python ready")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: /Run tests/ })).toBeEnabled();
});

test("the hint button climbs the written ladder", async ({ page }) => {
  const problem = getProblem("merge-windows")!;
  await openWithCode(page, problem.id, problem.starter);
  await page.getByRole("button", { name: /Hint: Nudge/ }).click();
  await expect(page.locator(".bubble").first()).toContainText(problem.parts[0].hints[0]);
  await expect(page.locator(".bubble").first()).toContainText("written");
  await expect(page.getByRole("button", { name: /Hint: Concept/ })).toBeVisible();
});

test("hints are still there after a reload", async ({ page }) => {
  const problem = getProblem("merge-windows")!;
  await page.goto(`practice/${problem.id}/`);
  await page.getByRole("button", { name: /Hint: Nudge/ }).click();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await expect(page.locator(".bubble").first()).toContainText(problem.parts[0].hints[0]);
  await expect(page.getByRole("button", { name: /Hint: Concept/ })).toBeVisible();
});

test("says so when a part passes but an earlier one broke", async ({ page }) => {
  // Part 2 works, but a key that was never set reads as -1 instead of None, which part 1 checks.
  const solution = readFileSync(join(import.meta.dirname, "..", "solutions", "config-store.py"), "utf8");
  const code = solution.replace("if key not in self.times:\n            return None", "if key not in self.times:\n            return -1");
  expect(code).not.toBe(solution);
  await page.addInitScript((code) => {
    const progress = { xp: 20, streak: 1, days: {}, topics: {}, problems: { "config-store": { partsDone: 1, hintLevels: [0, 0, 0], xpEarned: 20, code } } };
    window.localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
  }, code);
  await page.goto("practice/config-store/");
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.locator(".results")).toContainText("Part 2 passes, but an earlier part is failing again");
  await expect(page.locator(".result.fail")).toHaveCount(1);
  await expect(page.locator(".part.locked")).toHaveCount(1);
});

test("a replay types an attempt, runs the tests and ends on a pass", async ({ page }) => {
  test.setTimeout(120_000);
  const problem = getProblem("merge-windows")!;
  await page.goto("");
  await page.getByRole("link", { name: /Merge Maintenance Windows.*Watch/ }).click();
  await expect(page.locator(".replay-pill")).toBeVisible();
  await expect(page.locator(".bubble")).toHaveCount(3, { timeout: 90_000 });
  await expect(page.locator(".bubble").nth(2)).toContainText(problem.parts[0].hints[2]);
  await expect(page.getByRole("button", { name: "Tests 5/5" })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator(".replay-pill")).toHaveText("Replay finished");
  await page.getByRole("button", { name: "Exit replay" }).click();
  await expect(page.getByRole("button", { name: /Run tests/ })).toBeVisible();
  await expect(page.locator(".bubble")).toHaveCount(0);
});

test("a failing run keeps the problem page inside the window", async ({ page }) => {
  // Five tests that all fail, in a window short enough that the list doesn't fit the console.
  await page.setViewportSize({ width: 1440, height: 810 });
  const problem = getProblem("merge-windows")!;
  await openWithCode(page, problem.id, problem.starter);
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.locator(".result.fail")).toHaveCount(5);
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(pageHeight, "page is taller than the window").toBeLessThanOrEqual(810);
  await expect(page.locator(".console")).toBeInViewport({ ratio: 1 });
  // The last result is still reachable, by scrolling the console.
  await page.locator(".result").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".result").last()).toBeInViewport({ ratio: 1 });
});

test("an interview ends at time's up with a summary, and the coach comes back", async ({ page }) => {
  await playToTimesUp(page);
  const summary = page.getByRole("region", { name: "Interview summary" });
  await expect(summary).toContainText("2 of 3 parts passed · 2 test runs · no hints");
  await expect(summary.locator(".result").nth(0)).toContainText("passed at 12 min");
  await expect(summary.locator(".result").nth(1)).toContainText("passed at 31 min");
  await expect(summary.locator(".result").nth(2)).toContainText("not passed");
  await expect(page.locator(".coach")).toBeVisible();
  await summary.getByRole("button", { name: "Close summary" }).click();
  await expect(summary).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Interview mode", exact: true })).toBeVisible();
});

test("ending an interview early asks first, and no hint shows up during one", async ({ page }) => {
  const problem = getProblem("merge-windows")!;
  await openWithCode(page, problem.id, problem.starter);
  await minutesIn(page, 0);
  await page.getByRole("button", { name: "Interview mode" }).click();
  // Outside an interview, the same failure twice gets a free nudge.
  for (const runs of [1, 2]) {
    await page.getByRole("button", { name: /Run tests/ }).click();
    await expect(page.locator(".result.fail"), `run ${runs}`).toHaveCount(5);
    await expect(page.getByRole("button", { name: /Run tests/ })).toBeEnabled();
  }
  await minutesIn(page, 10);
  const timer = page.getByRole("button", { name: "Interview mode 35:00" });
  page.once("dialog", (d) => d.dismiss());
  await timer.click();
  await expect(timer).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await timer.click();
  const summary = page.getByRole("region", { name: "Interview summary" });
  await expect(summary).toContainText("Interview ended with 35:00 left");
  await expect(summary).toContainText("0 of 1 part passed · 2 test runs · no hints");
  await expect(page.locator(".coach")).toBeVisible();
  await expect(page.locator(".bubble")).toHaveCount(0);
});

test("solving every part ends the interview", async ({ page }) => {
  const solution = readFileSync(join(import.meta.dirname, "..", "solutions", "merge-windows.py"), "utf8");
  await openWithCode(page, "merge-windows", solution);
  await minutesIn(page, 0);
  await page.getByRole("button", { name: "Interview mode" }).click();
  await minutesIn(page, 20);
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.getByRole("heading", { name: "Solved with 25:00 left" })).toBeVisible();
  await expect(page.locator(".summary")).toContainText("1 of 1 part passed · 1 test run · no hints");
});
