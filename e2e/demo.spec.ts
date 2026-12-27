import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { getProblem, PROBLEMS } from "../lib/problems/index.ts";
import { REPLAYS } from "../lib/replays/index.ts";
import { minutesIn, playToTimesUp, pythonReady } from "./interview.ts";

/** Opens a problem with this code already in the editor, the way saved progress restores it. */
async function openWithCode(page: Page, id: string, code: string) {
  const parts = getProblem(id)!.parts.length;
  await page.addInitScript(
    ([id, code, parts]) => {
      const progress = { xp: 0, streak: 0, days: {}, topics: {}, problems: { [id]: { partsDone: 0, hintLevels: Array(parts).fill(0), xpEarned: 0, code } } };
      // Runs on every page load, so a reload keeps what the page saved.
      if (!window.localStorage.getItem("whiteboard-progress-v1")) window.localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
    },
    [id, code, parts] as const,
  );
  await page.goto(`practice/${id}/`);
  await pythonReady(page);
}

test("home lists the problems and says it's a demo", async ({ page }) => {
  await page.goto("");
  await expect(page.getByRole("note")).toContainText("Demo");
  await expect(page.locator(".problem")).toHaveCount(PROBLEMS.length);
  await expect(page.getByRole("link", { name: /^Watch a replay of/ })).toHaveCount(REPLAYS.length);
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
  await expect(page.locator(".results .fail")).toContainText("Check your connection");
  await page.getByRole("button", { name: "Try again" }).click();
  await pythonReady(page);
});

test("the hint button climbs the written ladder", async ({ page }) => {
  const problem = getProblem("merge-windows")!;
  await openWithCode(page, problem.id, problem.starter);
  await page.getByRole("button", { name: /Nudge hint/ }).click();
  await expect(page.locator(".bubble").first()).toContainText(problem.parts[0].hints[0]);
  await expect(page.locator(".bubble").first()).toContainText("written");
  await expect(page.getByRole("button", { name: /Concept hint/ })).toBeVisible();
});

test("hints are still there after a reload", async ({ page }) => {
  const problem = getProblem("merge-windows")!;
  await page.goto(`practice/${problem.id}/`);
  await page.getByRole("button", { name: /Nudge hint/ }).click();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await expect(page.locator(".bubble").first()).toContainText(problem.parts[0].hints[0]);
  await expect(page.getByRole("button", { name: /Concept hint/ })).toBeVisible();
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
  await page.getByRole("link", { name: "Watch a replay of Merge Maintenance Windows" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.locator(".bubble")).toHaveCount(3, { timeout: 90_000 });
  await expect(page.locator(".bubble").nth(2)).toContainText(problem.parts[0].hints[2]);
  await expect(page.getByRole("button", { name: "Tests 5/5" })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible();
  await page.getByRole("button", { name: "Exit replay" }).click();
  await expect(page.getByRole("button", { name: /Run tests/ })).toBeVisible();
  await expect(page.locator(".bubble")).toHaveCount(0);
});

test("a replay can be paused, stepped and dragged, and every moment looks the same both ways", async ({ page }) => {
  await page.goto("practice/merge-windows/?replay=1");
  await page.getByRole("button", { name: "Pause" }).click();
  const at = page.locator(".replay-at");
  const line = page.getByRole("slider", { name: "Replay position" });
  await line.press("End");
  await expect(at).toHaveText("9 of 9 Run 3");
  await expect(page.getByRole("button", { name: "Tests 5/5" })).toBeVisible({ timeout: 60_000 });

  const look = async () => ({
    at: await at.textContent(),
    tests: await page.locator(".tabs button").first().textContent(),
    failing: await page.locator(".result.fail").count(),
    hints: await page.locator(".bubble").count(),
    runs: await page.locator(".step.run").count(),
    steps: await page.locator(".ladder .used").count(),
    code: (await page.locator(".editor .view-lines:visible").textContent())?.replace(/\s/g, ""),
  });
  await line.press("Home");
  const forward = [await look()];
  for (let i = 1; i <= 9; i++) {
    await page.getByRole("button", { name: "Next step" }).click();
    await expect(at).toHaveText(new RegExp(`^${i} of 9`));
    await page.waitForTimeout(100); // the editor draws its text a moment later
    forward.push(await look());
  }
  expect(forward.map((s) => [s.runs, s.hints])).toEqual([[0, 0], [0, 0], [1, 0], [1, 1], [1, 1], [2, 1], [2, 2], [2, 3], [2, 3], [3, 3]]);
  expect(forward[0].code).toContain("pass");
  expect(forward[4].code).toContain("sorted(windows)");
  expect(forward[4].code).not.toContain("max(");
  expect(forward[9].code).toContain("max(");
  for (let i = 8; i >= 0; i--) {
    await page.getByRole("button", { name: "Previous step" }).click();
    await expect(at).toHaveText(new RegExp(`^${i} of 9`));
    await page.waitForTimeout(100);
    expect(await look()).toEqual(forward[i]);
  }

  // Dragging lands in the middle and stays there. Play goes on from that moment.
  const box = (await line.boundingBox())!;
  await page.mouse.move(box.x + 8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  const middle = await line.inputValue();
  expect(Number(middle)).toBeGreaterThan(0);
  await page.waitForTimeout(300);
  await expect(line).toHaveValue(middle);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(line).not.toHaveValue(middle);
});

test("leaving a replay partway keeps the visitor's code, results, hints and undo", async ({ page }) => {
  const problem = getProblem("merge-windows")!;
  await openWithCode(page, problem.id, problem.starter);
  await page.getByRole("button", { name: /Nudge hint/ }).click();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await page.locator(".editor .view-lines").click();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.type("# mine");
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.getByRole("button", { name: "Tests 0/5" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Run tests/ })).toBeEnabled();
  await page.locator(".editor .view-lines").click();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.type(" too");
  await page.getByRole("button", { name: "Watch a replay" }).click(); // before the edit is saved

  const code = page.locator(".editor .view-lines:visible");
  await page.getByRole("button", { name: "Next step" }).click();
  await expect(code).toContainText("merged.append");
  await expect(code).not.toContainText("mine");
  await page.getByRole("button", { name: "Exit replay" }).click();
  await expect(code).toContainText(/#\smine\stoo/);
  await expect(code).not.toContainText("merged.append");
  await expect(page.getByRole("button", { name: "Tests 0/5" })).toBeVisible();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await expect(page.locator(".step.run")).toHaveCount(1);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("whiteboard-progress-v1")!).problems["merge-windows"]);
  expect(saved.code).toContain("# mine too");
  expect(saved.runs).toHaveLength(1);
  // Undo goes back through the visitor's own typing, never to the replay's code.
  await code.click();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(code).not.toContainText("too");
  await expect(code).not.toContainText("merged.append");
});

test("a failing run keeps the problem page inside the window", async ({ page }) => {
  // Five tests that all fail, in a window short enough that the list doesn't fit the panel.
  await page.setViewportSize({ width: 1440, height: 810 });
  const problem = getProblem("merge-windows")!;
  await openWithCode(page, problem.id, problem.starter);
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.locator(".result.fail")).toHaveCount(5);
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(pageHeight, "page is taller than the window").toBeLessThanOrEqual(810);
  await expect(page.locator(".tests-pane")).toBeInViewport({ ratio: 1 });
  // The last result is still reachable, by scrolling the panel.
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
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText("35:00");
  const end = page.getByRole("button", { name: "End interview" });
  page.once("dialog", (d) => d.dismiss());
  await end.click();
  await expect(timer).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await end.click();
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

test("starts dark, and the light theme is there before the app's code runs", async ({ page }) => {
  await page.goto("");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Light mode" }).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  // With every script file blocked, only the one written into the page can set the theme.
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("practice/merge-windows/");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 244, 239)");
});

test("the switch changes the editor too", async ({ page }) => {
  await page.goto("practice/merge-windows/");
  const editor = page.locator(".monaco-editor-background").first();
  await expect(editor).toHaveCSS("background-color", "rgb(18, 17, 16)");
  await page.getByRole("button", { name: "Light mode" }).click();
  await expect(editor).toHaveCSS("background-color", "rgb(255, 254, 252)");
});

test("a failed test shows its input, what was expected and what came back", async ({ page }) => {
  await openWithCode(page, "merge-windows", "def merge_windows(windows):\n    return sorted(windows)[:1]\n");
  await page.getByRole("button", { name: /Run tests/ }).click();
  await expect(page.getByRole("button", { name: /Run tests/ })).toBeEnabled();
  const first = page.locator(".result.fail").first();
  await expect(first).toHaveAttribute("open", "");
  await expect(first.locator("dt")).toHaveText(["Input", "Expected", "Got"]);
  for (const value of await first.locator("dd").all()) await expect(value).not.toBeEmpty();
  // Failed tests come first, and the others open with a click.
  await expect(page.locator(".result").first()).toHaveClass(/fail/);
  const second = page.locator(".result.fail").nth(1);
  await expect(second.locator("dl")).toBeHidden();
  await second.locator("summary").click();
  await expect(second.locator("dl")).toBeVisible();
});

test("your own input runs, survives a reload and isn't a test run", async ({ page }) => {
  await openWithCode(page, "merge-windows", "def merge_windows(windows):\n    print('called')\n    return len(windows)\n");
  await page.getByRole("button", { name: "Your input" }).click();
  const box = page.getByRole("textbox", { name: /Type any call/ });
  await expect(box).toHaveValue(/merge_windows\(/); // filled in from the first test
  await box.fill("merge_windows([[1, 2], [3, 4]])");
  await box.press("Control+Enter");
  await expect(page.locator(".own-input dd")).toHaveText(["2", "called"]);
  await box.fill("merge_windows(");
  await page.getByRole("button", { name: /Run input/ }).click();
  await expect(page.locator(".own-input dd.got")).toContainText("SyntaxError");
  await page.reload();
  await page.getByRole("button", { name: "Your input" }).click();
  await expect(box).toHaveValue("merge_windows(");
  await expect(page.locator(".step.run")).toHaveCount(0);
  await expect(page.locator(".bubble")).toHaveCount(0);
});

test("panels resize and fold, by mouse and by keyboard, and stay that way", async ({ page }) => {
  await page.goto("practice/merge-windows/");
  const problem = page.getByRole("region", { name: "Problem", exact: true });
  const width = async () => Math.round((await problem.boundingBox())!.width);
  const edge = page.getByRole("separator", { name: "Problem panel size" });
  const before = await width();
  const at = (await edge.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + 200);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2 + 60, at.y + 200, { steps: 5 });
  await page.mouse.up();
  await expect.poll(width).toBe(before + 60);
  await edge.press("ArrowLeft");
  await expect.poll(width).toBe(before + 28);
  await page.reload();
  await expect.poll(width).toBe(before + 28);

  await page.getByRole("button", { name: "Hide the problem" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeHidden();
  await page.getByRole("button", { name: "Hide the coach" }).click();
  await expect(page.locator(".coach")).toBeHidden();
  await page.reload();
  await expect(page.locator(".coach")).toBeHidden();
  await page.getByRole("button", { name: "Show coach" }).click();
  await page.getByRole("button", { name: "Show problem" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".coach")).toBeVisible();

  await page.getByRole("separator", { name: "Tests panel size" }).press("Enter");
  await expect(page.locator(".tests-body")).toBeHidden();
  await expect(page.getByRole("button", { name: /Run tests/ })).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: /^Tests/ }).click();
  await expect(page.locator(".tests-body")).toBeVisible();
});

test("the problem list searches and filters, and a problem leads back to the same list", async ({ page }) => {
  const title = getProblem("merge-windows")!.title;
  await page.goto("");
  const rows = page.locator(".problem");
  await page.getByRole("searchbox", { name: "Search problems" }).fill("maintenance");
  await expect(rows).toHaveCount(1);
  await expect(page.locator(".found")).toHaveText(`1 of ${PROBLEMS.length}`);
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("link", { name: "All problems" }).click();
  await expect(rows).toHaveCount(1);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(rows).toHaveCount(PROBLEMS.length);

  const topic = "graphs"; // big enough to show without "Show all"
  await page.getByRole("navigation", { name: "Topics" }).getByRole("button", { name: new RegExp(topic, "i") }).click();
  await expect(rows).toHaveCount(PROBLEMS.filter((p) => p.topics.includes(topic)).length);
  await page.getByRole("combobox", { name: "Difficulty" }).selectOption("hard");
  await expect(rows).toHaveCount(PROBLEMS.filter((p) => p.topics.includes(topic) && p.difficulty === "hard").length);
});

test("an interview on a solved problem doesn't say its parts weren't passed", async ({ page }) => {
  await page.addInitScript(() => {
    const progress = { xp: 20, streak: 1, days: {}, topics: {}, problems: { "merge-windows": { partsDone: 1, hintLevels: [0], xpEarned: 20 } } };
    window.localStorage.setItem("whiteboard-progress-v1", JSON.stringify(progress));
  });
  await page.goto("practice/merge-windows/");
  await page.getByRole("button", { name: "Interview mode" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "End interview" }).click();
  const summary = page.getByRole("region", { name: "Interview summary" });
  await expect(summary).toContainText("1 of 1 part passed before you started · no test runs · no hints");
  await expect(summary.locator(".result")).toContainText("passed before you started");
  await expect(summary).not.toContainText("not passed");
});

for (const address of ["practice/no-such-problem/", "no-such-page"]) {
  test(`an address that isn't a page gets the app's own page: ${address}`, async ({ page }) => {
    const response = await page.goto(address);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "There's no page here" })).toBeVisible();
    await page.getByRole("link", { name: "See all problems" }).click();
    await expect(page.locator(".problem").first()).toBeVisible();
  });
}
