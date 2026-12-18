import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import {
  CLEAN_BONUS,
  HINT_COST,
  PART_XP,
  PROGRESS_KEY,
  levelFor,
  loadProgress,
  partXp,
  problemProgress,
  today,
  saveProgress,
  touchStreak,
  weakTopics,
  type Progress,
} from "../lib/progress.ts";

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

  it("prefers the new key when both are present", () => {
    fakeWindow({ [PROGRESS_KEY]: JSON.stringify({ xp: 5 }), "prep-coach-progress-v1": JSON.stringify({ xp: 99 }) });
    try {
      assert.equal(loadProgress().xp, 5);
    } finally {
      delete (globalThis as { window?: unknown }).window;
    }
  });
});
