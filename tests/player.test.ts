import { strict as assert } from "node:assert";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { getProblem } from "../lib/problems/index.ts";
import { REPLAYS, getReplay } from "../lib/replays/index.ts";
import { Player, TICK_MS } from "../lib/replays/player.ts";
import { NO_RUN, type RunOutcome } from "../lib/runner.ts";

const problem = getProblem("calm-stretch")!; // code, run, code, run, hint, hint, code, run, hint, code, run
const replay = getReplay("calm-stretch")!;
const tests = problem.parts[0].tests;
/** A run where the first `passed` tests pass. */
const came = (passed: number): RunOutcome => ({ ...NO_RUN, results: tests.map((t, i) => ({ name: t.name, part: 0, passed: i < passed })) });

describe("a replay's player", () => {
  let p: Player;
  let finished = 0;
  const know = (...passed: number[]) => passed.forEach((n) => p.report(p.nextRun()!, came(n)));
  beforeEach(() => {
    mock.timers.enable({ apis: ["setInterval"] });
    finished = 0;
    p = new Player(replay, problem, () => finished++);
  });
  afterEach(() => {
    p.pause();
    mock.timers.reset();
  });
  const shown = () => ({ code: p.code, ...p.scene });

  it("shows the same thing at a moment whichever way it got there", () => {
    know(1, 1, 3, tests.length);
    const forward = [shown()];
    while (p.at < p.length) {
      p.step(1);
      forward.push(shown());
    }
    assert.equal(forward.length, replay.steps.length + 1);
    assert.deepEqual(forward.map((s) => s.count), [...forward.keys()]);
    const back = [shown()];
    while (p.at > 0) {
      p.step(-1);
      back.unshift(shown());
    }
    assert.deepEqual(back, forward);
    p.seek(p.length);
    assert.deepEqual(shown(), forward.at(-1));
  });

  it("matches the code, results, hints and history at each step", () => {
    know(1, 1, 3, tests.length);
    assert.equal(p.code, problem.starter);
    p.step(1);
    assert.ok(replay.steps[0].type === "code" && p.code === replay.steps[0].code);
    assert.deepEqual(p.scene.outcome, NO_RUN);
    p.seek(p.beats[4].end); // the free nudge after two runs that failed the same way
    assert.equal(p.scene.name, "Free nudge");
    assert.deepEqual(p.scene.hints.map((h) => h.level), [1]);
    assert.deepEqual(p.scene.runs.map((r) => [r.n, r.passed, r.total, !!r.same, r.after]), [[1, 1, tests.length, false, 0], [2, 1, tests.length, true, 0]]);
    p.seek(p.beats[1].end);
    assert.equal(p.scene.name, "Run 1");
    assert.deepEqual([p.scene.runs.length, p.scene.hints.length], [1, 0]);
    p.seek((p.beats[2].start + p.beats[2].end) / 2);
    assert.notEqual(p.code, p.beats[1].code);
    assert.notEqual(p.code, p.beats[2].code);
    assert.equal(p.scene.outcome.results.length, tests.length, "the last results stay up while the next attempt is typed");
  });

  it("plays to the end, pauses in between and starts over", () => {
    know(1, 1, 3, tests.length);
    p.play();
    mock.timers.tick(p.beats[2].start);
    p.pause();
    const at = p.at;
    mock.timers.tick(5000);
    assert.equal(p.at, at);
    p.play();
    mock.timers.tick(p.length + 10 * TICK_MS);
    assert.deepEqual([p.at, p.playing, finished], [p.length, false, 1]);
    p.play();
    assert.deepEqual([p.at, p.playing], [0, true]);
  });

  it("pauses when it's moved by hand, and stays inside the replay", () => {
    p.play();
    p.seek(1e9);
    assert.deepEqual([p.at, p.playing], [p.length, false]);
    p.step(1);
    assert.equal(p.at, p.length);
    p.seek(-5);
    p.step(-1);
    assert.equal(p.at, 0);
  });

  it("steps back past the step on show, even in the pause after it", () => {
    know(1, 1, 3, tests.length);
    p.seek(p.beats[1].end + 200);
    p.step(-1);
    assert.deepEqual([p.scene.count, p.at], [1, p.beats[0].end]);
    p.seek(p.beats[2].start + 60);
    p.step(-1);
    assert.equal(p.scene.name, "Run 1");
    p.seek(p.beats[2].start + 60);
    p.step(1);
    assert.equal(p.at, p.beats[2].end);
  });

  it("waits at a run until its results are in", () => {
    p.play();
    mock.timers.tick(p.length);
    assert.ok(p.playing && p.scene.running);
    assert.equal(p.scene.name, "Run 1");
    know(1);
    assert.ok(!p.scene.running);
    mock.timers.tick(p.beats[2].end - p.beats[1].end);
    assert.equal(p.scene.name, "Writing code");
  });

  for (const r of REPLAYS) {
    it(`${r.problemId}: every step can be reached`, () => {
      const each = new Player(r, getProblem(r.problemId)!);
      for (const beat of each.beats) assert.ok(beat.end > (each.beats[each.beats.indexOf(beat) - 1]?.end ?? 0));
    });
  }
});
