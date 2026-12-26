import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, deadlineOf, endInterview, recordRun, startInterview, summarize } from "../lib/interview.ts";
import { getProblem } from "../lib/problems/index.ts";

const { parts } = getProblem("config-store")!;
const MIN = 60_000;
const start = 1_000_000;
/** The results of a run over the first `open` parts, with these parts failing one test. */
const run = (open: number, failing: number[] = []) =>
  parts.slice(0, open).flatMap((p, part) => p.tests.map((t, i) => ({ name: t.name, part, passed: !(failing.includes(part) && i === 0) })));

test("time's up: lists the parts passed, the runs and the hints seen before", () => {
  let s = startInterview(3, 2, start);
  s = recordRun(s, parts, run(1), start + 12 * MIN);
  s = recordRun(s, parts, run(2, [1]), start + 20 * MIN);
  s = endInterview(s, start + 45 * MIN);
  assert.deepEqual(s.passedAt, [start + 12 * MIN, null, null]);
  assert.deepEqual(summarize(s), {
    solved: false,
    title: "Time's up",
    facts: "1 of 3 parts passed · 2 test runs · 2 hints seen before you started",
  });
});

test("ending early says how much time was left", () => {
  const s = endInterview(startInterview(1, 0, start), start + 10 * MIN);
  assert.equal(summarize(s).title, "Interview ended with 35:00 left");
  assert.equal(summarize(s).facts, "0 of 1 part passed · no test runs · no hints");
});

test("passing every part ends the interview, and the first pass keeps its time", () => {
  let s = recordRun(startInterview(3, 0, start), parts, run(1), start + 5 * MIN);
  s = recordRun(s, parts, run(2), start + 15 * MIN);
  assert.equal(s.endedAt, null);
  s = recordRun(s, parts, run(3), start + 30 * MIN);
  assert.equal(s.endedAt, start + 30 * MIN);
  assert.deepEqual(s.passedAt, [5, 15, 30].map((m) => start + m * MIN));
  assert.equal(summarize(s).title, "Solved with 15:00 left");
});

test("a part counts only when the parts before it pass too, and an empty run passes nothing", () => {
  const s = startInterview(3, 0, start);
  assert.deepEqual(recordRun(s, parts, run(3, [0]), start).passedAt, [null, null, null]);
  assert.deepEqual(recordRun(s, parts, [], start).passedAt, [null, null, null]);
});

test("nothing is dated after the deadline", () => {
  const s = startInterview(3, 0, start);
  assert.equal(endInterview(s, start + 3 * 60 * MIN).endedAt, deadlineOf(s));
  // Started before the end, finished after: it counts, and the interview still ended on time.
  const late = recordRun(endInterview(s, deadlineOf(s)), parts, run(3), deadlineOf(s) + 4000);
  assert.equal(late.endedAt, deadlineOf(s));
  assert.equal(late.passedAt[2], deadlineOf(s));
  assert.equal(summarize(late).title, "Time's up");
});

test("clock pads minutes and seconds", () => {
  assert.equal(clock(45 * MIN), "45:00");
  assert.equal(clock(61_999), "01:01");
});
