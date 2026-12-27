import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import {
  CLEAN_BONUS,
  HINT_COST,
  PART_XP,
  PROGRESS_KEY,
  addRun,
  countAttempt,
  history,
  levelFor,
  loadProgress,
  partXp,
  problemProgress,
  restoreHints,
  today,
  saveProgress,
  touchStreak,
  weakTopics,
  type Progress,
  type RunMark,
} from "../lib/progress.ts";

import { getProblem } from "../lib/problems/index.ts";

const fresh = (): Progress => ({ xp: 0, streak: 0, days: {}, problems: {}, topics: {} });
// Noon local time, so a day boundary never depends on the machine's time zone.
const day = (iso: string) => new Date(`${iso}T12:00:00`);

describe("XP and levels", () => {
  it("takes the hint cost off each part and never goes below 4", () => {
    assert.equal(partXp(0), PART_XP);
    assert.equal(partXp(2), PART_XP - 2 * HINT_COST);
    assert.equal(partXp(4), 4);
    assert.equal(partXp(10), 4);
    assert.ok(CLEAN_BONUS > 0);
  });

  it("levels up every 100 XP", () => {
    assert.deepEqual(levelFor(0), { level: 1, into: 0, next: 100 });
    assert.deepEqual(levelFor(250), { level: 3, into: 50, next: 100 });
  });
});

describe("touchStreak", () => {
  it("starts at one on the first solve", () => {
    const p = fresh();
    touchStreak(p, day("2026-03-02"));
    assert.equal(p.streak, 1);
    assert.equal(p.lastDay, today(day("2026-03-02")));
  });

  it("counts a day only once", () => {
    const p = fresh();
    touchStreak(p, day("2026-03-02"));
    touchStreak(p, day("2026-03-02"));
    assert.equal(p.streak, 1);
  });

  it("grows on back-to-back days", () => {
    const p = fresh();
    for (const d of ["2026-03-02", "2026-03-03", "2026-03-04"]) touchStreak(p, day(d));
    assert.equal(p.streak, 3);
  });

  it("forgives one missed day a week", () => {
    const p = fresh();
    touchStreak(p, day("2026-03-02")); // Monday
    touchStreak(p, day("2026-03-04")); // missed Tuesday: freeze used
    assert.equal(p.streak, 2);
    touchStreak(p, day("2026-03-06")); // missed Thursday, same week: resets
    assert.equal(p.streak, 1);
  });

  it("gives a fresh freeze the next week", () => {
    const p = fresh();
    touchStreak(p, day("2026-03-02"));
    touchStreak(p, day("2026-03-04"));
    touchStreak(p, day("2026-03-05"));
    touchStreak(p, day("2026-03-06"));
    touchStreak(p, day("2026-03-07"));
    touchStreak(p, day("2026-03-08"));
    touchStreak(p, day("2026-03-10")); // next ISO week, missed Monday
    assert.equal(p.streak, 7);
  });

  it("resets after two missed days", () => {
    const p = fresh();
    touchStreak(p, day("2026-03-02"));
    touchStreak(p, day("2026-03-05"));
    assert.equal(p.streak, 1);
  });
});

describe("problemProgress", () => {
  it("makes a blank record with one hint slot per part", () => {
    assert.deepEqual(problemProgress(fresh(), "x", 3), { partsDone: 0, hintLevels: [0, 0, 0], xpEarned: 0 });
  });

  it("pads an older record when a problem gains a part", () => {
    const p = fresh();
    p.problems.x = { partsDone: 1, hintLevels: [2], xpEarned: 12 };
    assert.deepEqual(problemProgress(p, "x", 3).hintLevels, [2, 0, 0]);
  });
});

describe("weakTopics", () => {
  it("puts topics with more hints and fewer solves first", () => {
    const p = fresh();
    p.topics = {
      hashing: { attempts: 3, hints: 0, solved: 3 },
      graphs: { attempts: 3, hints: 8, solved: 1 },
      intervals: { attempts: 2, hints: 2, solved: 2 },
    };
    assert.deepEqual(weakTopics(p).map((t) => t.topic), ["graphs", "intervals", "hashing"]);
  });
});

describe("countAttempt", () => {
  const problem = getProblem("config-store")!;

  it("counts a part once, the first time it's tried", () => {
    const p = fresh();
    assert.equal(countAttempt(p, problem, 0), true);
    assert.equal(countAttempt(p, problem, 0), false);
    assert.equal(countAttempt(p, problem, 1), true);
    assert.deepEqual(p.topics.design, { attempts: 2, hints: 0, solved: 0 });
  });

  it("doesn't count a part that's already solved", () => {
    const p = fresh();
    p.problems[problem.id] = { partsDone: 1, hintLevels: [0, 0, 0], xpEarned: 20 };
    assert.equal(countAttempt(p, problem, 0), false);
  });

  it("puts a topic that was tried and not solved ahead of a solved one", () => {
    const p = fresh();
    p.topics.hashing = { attempts: 1, hints: 0, solved: 1 };
    countAttempt(p, problem, 0);
    assert.equal(weakTopics(p).at(-1)?.topic, "hashing");
  });
});

describe("restoreHints", () => {
  const problem = getProblem("merge-windows")!;
  const hint = (level: 1 | 2, text: string) => ({ part: 0, level, text, source: "claude-code" as const, auto: false });

  it("brings back the hints that were shown", () => {
    const hints = [hint(1, "live nudge"), hint(2, "live concept")];
    assert.deepEqual(restoreHints(problem, { partsDone: 0, hintLevels: [2], xpEarned: 0, hints }), hints);
  });

  it("uses the written hint for a step whose text wasn't kept", () => {
    const restored = restoreHints(problem, { partsDone: 0, hintLevels: [2], xpEarned: 0, hints: [hint(2, "live concept")] });
    assert.deepEqual(restored.map((h) => [h.level, h.text, h.source]), [
      [1, problem.parts[0].hints[0], "written"],
      [2, "live concept", "claude-code"],
    ]);
  });

  it("shows nothing when no hint was used", () => {
    assert.deepEqual(restoreHints(problem, problemProgress(fresh(), problem.id, 1)), []);
  });
});

describe("saved progress", () => {
  function fakeWindow(start: Record<string, string>) {
    const store = new Map(Object.entries(start));
    const events: string[] = [];
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
      dispatchEvent: (e: Event) => (events.push(e.type), true),
    };
    return { store, events };
  }

  it("still loads progress saved under the old prep-coach key, then moves it", () => {
    const { store } = fakeWindow({ "prep-coach-progress-v1": JSON.stringify({ xp: 120, streak: 3 }) });
    try {
      const p = loadProgress();
      assert.equal(p.xp, 120);
      assert.equal(p.streak, 3);
      saveProgress(p);
      assert.equal(JSON.parse(store.get(PROGRESS_KEY)!).xp, 120);
      assert.equal(store.has("prep-coach-progress-v1"), false);
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
  });

  it("carries on when storage is full or turned off", () => {
    const { events } = fakeWindow({});
    const w = (globalThis as unknown as { window: { localStorage: { setItem: () => void } } }).window;
    w.localStorage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    try {
      assert.doesNotThrow(() => saveProgress(fresh()));
      assert.deepEqual(events, []);
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
  });

  it("prefers the new key when both are present", () => {
    fakeWindow({ [PROGRESS_KEY]: JSON.stringify({ xp: 5 }), "prep-coach-progress-v1": JSON.stringify({ xp: 99 }) });
    try {
      assert.equal(loadProgress().xp, 5);
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
  });
});

describe("the coach's history", () => {
  const run = (after: number, passed = 1): Omit<RunMark, "n"> => ({ part: 0, passed, total: 5, after });
  const names = (steps: ReturnType<typeof history<string>>) =>
    steps.map((s) => (s.kind === "hint" ? s.hint : s.kind === "run" ? `run ${s.run.n}` : `${s.count} more`));

  it("numbers runs without starting over, and keeps the latest ones", () => {
    let runs: RunMark[] = [];
    for (let i = 0; i < 40; i++) runs = addRun(runs, run(0));
    assert.equal(runs.length, 30);
    assert.deepEqual([runs[0].n, runs.at(-1)!.n], [11, 40]);
  });

  it("puts each run where it happened between the hints", () => {
    const runs = [run(0), run(1), run(2)].reduce<RunMark[]>(addRun, []);
    assert.deepEqual(names(history(runs, ["nudge", "concept"])), ["run 1", "nudge", "run 2", "concept", "run 3"]);
  });

  it("lists only the last two of many runs in a row", () => {
    const runs = [run(0), run(0), run(0), run(0), run(1)].reduce<RunMark[]>(addRun, []);
    assert.deepEqual(names(history(runs, ["nudge"])), ["2 more", "run 3", "run 4", "nudge", "run 5"]);
    assert.deepEqual(names(history([], ["nudge"])), ["nudge"]);
  });
});
