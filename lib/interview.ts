import type { Part, TestResult } from "./types.ts";

export const INTERVIEW_MINUTES = 45;

/** One run of interview mode. It lives as long as the page does and isn't saved. */
export type Interview = {
  startedAt: number;
  /** null while the clock runs. */
  endedAt: number | null;
  /** When each part's tests first passed during this interview, with every part before it passing too. */
  passedAt: (number | null)[];
  runs: number;
  /** Parts already passed when it started. The parts open in order, so these are the first ones. */
  doneBefore: number;
  /** Hints already on screen when it started. None are given while it runs. */
  hintsBefore: number;
};

export const startInterview = (parts: number, doneBefore: number, hintsBefore: number, now: number): Interview => ({
  startedAt: now,
  endedAt: null,
  passedAt: Array(parts).fill(null),
  runs: 0,
  doneBefore,
  hintsBefore,
});

export const deadlineOf = (s: Interview) => s.startedAt + INTERVIEW_MINUTES * 60_000;

/** A sleeping laptop can notice the end late, so nothing is dated after the deadline. */
export const endInterview = (s: Interview, now: number): Interview => ({ ...s, endedAt: s.endedAt ?? Math.min(now, deadlineOf(s)) });

/** Adds a test run. Passing every part ends the interview. */
export function recordRun(s: Interview, parts: Part[], results: TestResult[], now: number): Interview {
  const failing = parts.findIndex((part, i) => !part.tests.every((t) => results.some((r) => r.part === i && r.name === t.name && r.passed)));
  const passing = failing < 0 ? parts.length : failing;
  const passedAt = s.passedAt.map((at, i) => at ?? (i < passing ? Math.min(now, deadlineOf(s)) : null));
  const next = { ...s, runs: s.runs + 1, passedAt };
  return passing === parts.length ? endInterview(next, now) : next;
}

/** Milliseconds as mm:ss. */
export function clock(ms: number) {
  const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
  return `${two(ms / 60_000)}:${two((ms % 60_000) / 1000)}`;
}

/** Whether a part had passed before the interview and wasn't passed again during it. */
export const passedBefore = (s: Interview, part: number) => s.passedAt[part] === null && part < s.doneBefore;

/** The heading and the one line of facts for an interview that has ended. */
export function summarize(s: Interview) {
  const left = deadlineOf(s) - (s.endedAt ?? s.startedAt);
  const total = s.passedAt.length;
  const earlier = s.passedAt.filter((_, i) => passedBefore(s, i)).length;
  const passed = s.passedAt.filter((at) => at !== null).length + earlier;
  /** Solved here, not before. */
  const solved = passed === total && !earlier;
  const when = earlier ? `${earlier === passed ? "" : `, ${earlier}`} before you started` : "";
  const count = (n: number, what: string) => `${n || "no"} ${what}${n === 1 ? "" : "s"}`;
  return {
    solved,
    /** Nothing is left to finish, whenever it was passed. */
    complete: passed === total,
    title: left === 0 ? "Time's up" : `${solved ? "Solved" : "Interview ended"} with ${clock(left)} left`,
    facts: [
      `${passed} of ${total} part${total === 1 ? "" : "s"} passed${when}`,
      count(s.runs, "test run"),
      s.hintsBefore ? `${count(s.hintsBefore, "hint")} seen before you started` : "no hints",
    ].join(" · "),
  };
}
