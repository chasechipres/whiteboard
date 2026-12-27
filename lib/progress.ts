"use client";
// Progress lives in this browser's localStorage. No account needed yet.
import { firstFailure, type RunOutcome } from "./runner.ts";
import type { HintLevel, HintResponse, Problem } from "./types.ts";

/** A hint the coach has shown, as it appears in the panel. */
export type CoachMsg = {
  part: number;
  level: HintLevel;
  text: string;
  source: HintResponse["source"];
  auto: boolean;
  note?: string;
};

export type ProblemProgress = {
  partsDone: number;
  /** Highest hint level used per part (0 = none). */
  hintLevels: number[];
  xpEarned: number;
  solvedAt?: string;
  code?: string;
  /** Hints already shown, so a reload doesn't lose them. */
  hints?: CoachMsg[];
  /** Free nudges already given, as "part:trigger". */
  nudged?: string[];
  /** Parts whose tests have been run at least once. */
  tried?: number[];
  /** The latest test runs, oldest first, for the coach's history. */
  runs?: RunMark[];
  /** What was typed in the "Your input" tab. */
  input?: string;
};

/** One line in the coach's history. */
export type RunMark = {
  /** Counts every run on the problem, so numbers don't restart when old ones are dropped. */
  n: number;
  part: number;
  passed: number;
  total: number;
  /** The first failure is the same one as in the run before. */
  same?: boolean;
  /** The code stopped before any test ran, or ran past the time limit. */
  stopped?: "error" | "slow";
  /** How many hints this part had shown by then, which puts the run in its place between them. */
  after: number;
};

/** attempts counts the parts tried, solved the parts passed. */
export type TopicStat = { attempts: number; hints: number; solved: number };

export type Progress = {
  xp: number;
  streak: number;
  lastDay?: string;
  /** ISO week (yyyy-Www) whose free streak freeze was used. */
  freezeWeek?: string;
  days: Record<string, number>;
  problems: Record<string, ProblemProgress>;
  topics: Record<string, TopicStat>;
};

export const PROGRESS_KEY = "whiteboard-progress-v1";
// The app was called prep-coach; progress saved under the old key still loads.
const LEGACY_KEY = "prep-coach-progress-v1";
export const PROGRESS_EVENT = "whiteboard-progress";

const empty = (): Progress => ({ xp: 0, streak: 0, days: {}, problems: {}, topics: {} });

export function loadProgress(): Progress {
  if (typeof window === "undefined") return empty();
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

export function saveProgress(p: Progress) {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    window.localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Storage is full or turned off. Practice goes on; it just won't be remembered.
    return;
  }
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}

export function today(d = new Date()) {
  return d.toLocaleDateString("en-CA"); // yyyy-mm-dd in local time
}

function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}

/** Streak with one free freeze per week: missing a single day keeps it alive once a week. */
export function touchStreak(p: Progress, now = new Date()) {
  const t = today(now);
  if (p.lastDay === t) return;
  const gap = p.lastDay ? daysBetween(p.lastDay, t) : Infinity;
  const week = isoWeek(now);
  if (gap === 1) p.streak += 1;
  else if (gap === 2 && p.freezeWeek !== week) {
    p.streak += 1;
    p.freezeWeek = week;
  } else p.streak = 1;
  p.lastDay = t;
}

export const PART_XP = 20;
export const HINT_COST = 4;
export const CLEAN_BONUS = 10;

export function partXp(hintLevel: number) {
  return Math.max(4, PART_XP - HINT_COST * hintLevel);
}

export function levelFor(xp: number) {
  const level = Math.floor(xp / 100) + 1;
  return { level, into: xp % 100, next: 100 };
}

export function problemProgress(p: Progress, id: string, parts: number): ProblemProgress {
  const existing = p.problems[id];
  if (existing) {
    while (existing.hintLevels.length < parts) existing.hintLevels.push(0);
    return existing;
  }
  return { partsDone: 0, hintLevels: Array(parts).fill(0), xpEarned: 0 };
}

/** Counts a part as tried the first time its tests run. Returns false if it was already counted. */
export function countAttempt(p: Progress, problem: Problem, part: number) {
  const pp = problemProgress(p, problem.id, problem.parts.length);
  if (pp.partsDone > part || pp.tried?.includes(part)) return false;
  pp.tried = [...(pp.tried ?? []), part];
  p.problems[problem.id] = pp;
  for (const t of problem.topics) (p.topics[t] ??= { attempts: 0, hints: 0, solved: 0 }).attempts += 1;
  return true;
}

/**
 * The hints to show when a problem is opened again. A step that was used but whose text wasn't kept (progress from
 * before hints were saved, or a page closed mid-hint) gets its written hint, so nothing paid for is lost.
 */
export function restoreHints(problem: Problem, pp: ProblemProgress): CoachMsg[] {
  const hints = [...(pp.hints ?? [])];
  problem.parts.forEach((p, part) => {
    for (let level = 1; level <= Math.min(4, pp.hintLevels[part] ?? 0); level++) {
      if (hints.some((h) => h.part === part && h.level === level)) continue;
      hints.push({ part, level: level as HintLevel, text: p.hints[level - 1], source: "written", auto: false });
    }
  });
  return hints.sort((a, b) => a.part - b.part || a.level - b.level);
}

const RUNS_KEPT = 30;

/** A run's line in the history. `before` is the failure the run before it ended on. */
export function markRun(o: RunOutcome, before: string | null, at: Pick<RunMark, "part" | "total" | "after">): Omit<RunMark, "n"> {
  const failing = firstFailure(o);
  return {
    ...at,
    passed: o.results.filter((r) => r.passed).length,
    ...(failing !== null && failing === before && { same: true }),
    ...((o.compileError || o.timedOut) && { stopped: o.compileError ? "error" : "slow" }),
  };
}

/** Adds a run to a problem's history and returns it with its number. */
export function addRun(runs: RunMark[], run: Omit<RunMark, "n">): RunMark[] {
  return [...runs, { ...run, n: (runs.at(-1)?.n ?? 0) + 1 }].slice(-RUNS_KEPT);
}

export type Step<H> = { kind: "hint"; hint: H } | { kind: "run"; run: RunMark } | { kind: "more"; count: number };

/** One part's runs and hints in the order they happened. Of several runs in a row, only the last two are listed. */
export function history<H>(runs: RunMark[], hints: H[]): Step<H>[] {
  const steps: Step<H>[] = [];
  let next = 0;
  const runsUpTo = (shown: number) => {
    const from = next;
    while (next < runs.length && runs[next].after <= shown) next++;
    const row = runs.slice(from, next);
    if (row.length > 2) steps.push({ kind: "more", count: row.length - 2 });
    for (const run of row.slice(-2)) steps.push({ kind: "run", run });
  };
  hints.forEach((hint, i) => {
    runsUpTo(i);
    steps.push({ kind: "hint", hint });
  });
  runsUpTo(Infinity);
  return steps;
}

/** Topics sorted weakest first: low solve rate and many hints per attempt. */
export function weakTopics(p: Progress) {
  return Object.entries(p.topics)
    .map(([topic, s]) => ({ topic, score: (s.solved + 1) / (s.attempts + 1) - 0.1 * (s.hints / Math.max(1, s.attempts)) }))
    .sort((a, b) => a.score - b.score);
}
