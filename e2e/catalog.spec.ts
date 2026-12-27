// Runs every reference solution and every starter in the browser's own Python. A browser gives Python less memory and a
// smaller stack than Node does, so a big test can pass in `npm run test:problems` and still crash the page.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { PROBLEMS } from "../lib/problems/index.ts";

/** Half the app's 8-second limit, so there's room for a slower computer. */
const FAST_ENOUGH_MS = 4000;

test("every solution passes in the browser, and no starter crashes it", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("");
  const jobs = PROBLEMS.map((p) => ({
    id: p.id,
    tests: p.parts.flatMap((part, i) => part.tests.map((t) => ({ ...t, part: i }))),
    solution: readFileSync(join(import.meta.dirname, "..", "solutions", `${p.id}.py`), "utf8"),
    starter: p.starter,
  }));
  const results = await page.evaluate(async (jobs) => {
    type Reply = { type: string; id?: string; name?: string; passed?: boolean; error?: string };
    const worker = new Worker(new URL("runner/py-worker.js", document.baseURI));
    const run = (id: string, code: string, tests: unknown) =>
      new Promise<Reply[]>((resolve) => {
        const replies: Reply[] = [];
        worker.onmessage = (e: MessageEvent<Reply>) => {
          if (e.data.id !== id && e.data.type !== "fatal") return;
          replies.push(e.data);
          if (e.data.type === "done" || e.data.type === "fatal") resolve(replies);
        };
        worker.postMessage({ id, code, tests });
      });
    const out: { id: string; problems: string[]; ms: number }[] = [];
    await run("warm-up", "", []);
    for (const job of jobs) {
      const start = performance.now();
      const solved = await run(`${job.id}/solution`, job.solution, job.tests);
      const ms = Math.round(performance.now() - start);
      const started = await run(`${job.id}/starter`, job.starter, job.tests);
      const bad = [...solved.filter((r) => r.type === "compile" || r.type === "fatal" || (r.type === "test" && !r.passed)), ...started.filter((r) => r.type === "fatal")];
      out.push({ id: job.id, problems: bad.map((r) => `${r.id} ${r.name ?? r.type}: ${r.error}`), ms });
      if (bad.some((r) => r.type === "fatal")) break; // Python is gone, so nothing after this can run.
    }
    return out;
  }, jobs);
  console.log(results.map((r) => `${r.id} ${r.ms} ms`).join("\n"));
  expect(results.flatMap((r) => r.problems)).toEqual([]);
  expect(results.length).toBe(PROBLEMS.length);
  expect(results.filter((r) => r.ms > FAST_ENOUGH_MS)).toEqual([]);
});
