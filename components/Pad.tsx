"use client";
import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CoachPanel } from "./CoachPanel.tsx";
import { Divider } from "./Divider.tsx";
import { Icon, type IconName } from "./Icon.tsx";
import { OwnInput } from "./OwnInput.tsx";
import { Results } from "./Results.tsx";
import { Mascot } from "./Mascot.tsx";
import { ThemeToggle, useTheme } from "./ThemeToggle.tsx";
import { FILTERS_KEY, topicName } from "@/lib/catalog.ts";
import { startingInput } from "@/lib/ownInput.ts";
import { PANES_KEY, defaultPanes, readPanes, type Pane, type Side } from "@/lib/panes.ts";
import { readSaved, save } from "@/lib/storage.ts";
import { NOT_RUNNING, PyRunner, type PyStatus, type RunTest } from "@/lib/runner.ts";
import { DEMO } from "@/lib/site.ts";
import { getReplay } from "@/lib/replays/index.ts";
import { typingFrames } from "@/lib/replays/typing.ts";
import type { Replay, ReplayStep } from "@/lib/replays/types.ts";
import { Countdown } from "./Countdown.tsx";
import { InterviewSummary } from "./InterviewSummary.tsx";
import { INTERVIEW_MINUTES, deadlineOf, endInterview, recordRun, startInterview, summarize, type Interview } from "@/lib/interview.ts";
import {
  CLEAN_BONUS,
  addRun,
  countAttempt,
  loadProgress,
  partXp,
  problemProgress,
  restoreHints,
  saveProgress,
  today,
  touchStreak,
  type CoachMsg as SavedHint,
  type RunMark,
} from "@/lib/progress.ts";
import {
  type HintLevel,
  type HintRequest,
  type HintResponse,
  type Problem,
  type TestResult,
} from "@/lib/types.ts";

type CoachMsg = SavedHint & {
  /** Shown by a replay, and cleared when it ends. */
  replay?: boolean;
};

type ShownRun = RunMark & { replay?: boolean };

/** What the "Your input" tab last ran. */
export type Ran = { value?: string | null; error?: string; printed?: string };

/** What a phone shows, one at a time. Wider screens show everything. */
type View = "problem" | "code" | "tests" | "coach";
const VIEWS: { view: View; name: string; icon: IconName | null }[] = [
  { view: "problem", name: "Problem", icon: "file" },
  { view: "code", name: "Code", icon: "code" },
  { view: "tests", name: "Tests", icon: "tests" },
  { view: "coach", name: "Coach", icon: null },
];

/** What the coach is told about the last run. */
type RunOutcome = { results: TestResult[]; compileError: string | null; timedOut: boolean };

type CoachStatus = { source: "claude-code" | "written"; detail: string };

const IDLE_MS = 90_000;
const TYPE_MS = 28;
/** Minutes left when the interview timer turns red. */
const LOW_MINUTES = 5;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

function bringIntoView(el: Element) {
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
}

/** The editor in each theme's colors, from the same palette as globals.css. */
const editorTheme = (base: "vs-dark" | "vs", c: Record<"bg" | "ink" | "keyword" | "string" | "number" | "comment" | "line" | "gutter" | "select" | "cursor" | "guide", string>) => ({
  base,
  inherit: true,
  rules: [
    { token: "", foreground: c.ink },
    { token: "keyword", foreground: c.keyword },
    { token: "string", foreground: c.string },
    { token: "number", foreground: c.number },
    { token: "comment", foreground: c.comment, fontStyle: "italic" },
    { token: "type", foreground: c.number },
  ],
  colors: {
    "editor.background": `#${c.bg}`,
    "editor.foreground": `#${c.ink}`,
    "editor.lineHighlightBackground": `#${c.line}`,
    "editor.lineHighlightBorder": `#${c.line}`,
    "editorLineNumber.foreground": `#${c.gutter}`,
    "editorLineNumber.activeForeground": `#${c.ink}`,
    "editor.selectionBackground": `#${c.select}`,
    "editorCursor.foreground": `#${c.cursor}`,
    "editorIndentGuide.background1": `#${c.guide}`,
    "editorIndentGuide.activeBackground1": `#${c.gutter}`,
    "editorBracketHighlight.foreground1": `#${c.ink}`,
    "editorBracketHighlight.foreground2": `#${c.keyword}`,
    "editorBracketHighlight.foreground3": `#${c.string}`,
  },
});
const EDITOR_THEMES = {
  dark: editorTheme("vs-dark", {
    bg: "121110", ink: "ece6dc", keyword: "b4b3ff", string: "ffb79c", number: "8bd9b1", comment: "988f84",
    line: "1d1c1a", gutter: "6d665d", select: "3f3d66", cursor: "ff8f70", guide: "2a2826",
  }),
  light: editorTheme("vs", {
    bg: "fffefc", ink: "2b2620", keyword: "4f49c8", string: "a8431f", number: "0b7a50", comment: "716959",
    line: "f6f3ed", gutter: "9a9184", select: "d9d7ff", cursor: "d4532c", guide: "e9e4da",
  }),
};

export function Pad({ problem }: { problem: Problem }) {
  const runner = useRef<PyRunner | null>(null);
  const [python, setPython] = useState<PyStatus>("loading");
  const [code, setCode] = useState(problem.starter);
  const [unlocked, setUnlocked] = useState(0); // index of the current (highest open) part
  const [partsDone, setPartsDone] = useState(0);
  const [hintLevels, setHintLevels] = useState<number[]>(() => problem.parts.map(() => 0));
  const [results, setResults] = useState<TestResult[]>([]);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [stdout, setStdout] = useState("");
  const [runNote, setRunNote] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<"tests" | "input" | "output">("tests");
  const [view, setView] = useState<View>("problem");
  const [runs, setRuns] = useState<ShownRun[]>([]);
  const [input, setInput] = useState(() => startingInput(problem, 0));
  const [ran, setRan] = useState<Ran | null>(null);
  const [panes, setPanes] = useState(defaultPanes);
  const [allProblems, setAllProblems] = useState("/");
  const [seenHints, setSeenHints] = useState(0);
  const theme = useTheme();
  const [coach, setCoach] = useState<CoachMsg[]>([]);
  const coachRef = useRef(coach);
  coachRef.current = coach;
  const [asking, setAsking] = useState(false);
  const [status, setStatus] = useState<CoachStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [session, setSession] = useState<Interview | null>(null); // the running or just ended interview
  const interview = !!session && session.endedAt === null;
  const [minutesLeft, setMinutesLeft] = useState(INTERVIEW_MINUTES);
  const summary = useRef<HTMLElement>(null);
  const [replay, setReplay] = useState<Replay | null>(null);
  const [replayDone, setReplayDone] = useState(false);
  const [recording, setRecording] = useState(false);

  // The last edit or finished run. The idle nudge counts from here.
  const lastActive = useRef(Date.now());
  const lastFailing = useRef<string | null>(null);
  const codeRef = useRef(code);
  codeRef.current = code;
  // A replay drives the editor and the tests; while it plays, nothing is saved and no XP is earned.
  const replaying = useRef(false);
  const replayToken = useRef(0);
  // Ends when the page is left, so a live hint nobody will read stops using the Claude plan.
  const leaving = useRef<AbortController | null>(null);
  // Recording (local only, ?record in the URL): code snapshots, runs and hints, saved as a replay file.
  const recorder = useRef<{ last: number; code: string; steps: ReplayStep[] } | null>(null);
  const replayFor = useMemo(() => getReplay(problem.id), [problem]);

  // Load saved progress and code for this problem.
  useEffect(() => {
    const p = loadProgress();
    const pp = problemProgress(p, problem.id, problem.parts.length);
    if (pp.code) setCode(pp.code);
    setPartsDone(pp.partsDone);
    setUnlocked(Math.min(pp.partsDone, problem.parts.length - 1));
    setHintLevels(pp.hintLevels);
    const hints = restoreHints(problem, pp);
    setCoach(hints);
    setSeenHints(hints.length);
    setRuns(pp.runs ?? []);
    setInput(pp.input ?? startingInput(problem, Math.min(pp.partsDone, problem.parts.length - 1)));
    setAllProblems(`/${readSaved(FILTERS_KEY, "sessionStorage") ?? ""}`);
  }, [problem]);

  // Before the first paint in the browser, so saved panel sizes don't jump into place.
  useLayoutEffect(() => setPanes(readPanes(readSaved(PANES_KEY))), []);
  const setPane = (side: Side, pane: Pane) => {
    const next = { ...panes, [side]: pane };
    setPanes(next);
    save(PANES_KEY, JSON.stringify(next));
  };

  const editInput = (next: string) => {
    setInput(next);
    const p = loadProgress();
    const pp = problemProgress(p, problem.id, problem.parts.length);
    pp.input = next;
    p.problems[problem.id] = pp;
    saveProgress(p);
  };

  // Saves the code shortly after typing pauses, and right away when the page is left.
  const unsaved = useRef<{ code: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const flushCode = useCallback(() => {
    if (!unsaved.current) return;
    clearTimeout(unsaved.current.timer);
    const p = loadProgress();
    const pp = problemProgress(p, problem.id, problem.parts.length);
    pp.code = unsaved.current.code;
    unsaved.current = null;
    p.problems[problem.id] = pp;
    saveProgress(p);
  }, [problem]);
  const edit = (next: string) => {
    setCode(next);
    lastActive.current = Date.now();
    if (unsaved.current) clearTimeout(unsaved.current.timer);
    unsaved.current = { code: next, timer: setTimeout(flushCode, 800) };
  };
  useEffect(() => {
    window.addEventListener("pagehide", flushCode);
    return () => {
      window.removeEventListener("pagehide", flushCode);
      flushCode();
    };
  }, [flushCode]);

  const record = useCallback((step: ReplayStep) => {
    const r = recorder.current;
    if (!r || replaying.current) return;
    const now = Date.now();
    r.steps.push({ ...step, wait: Math.min(3000, Math.max(400, now - r.last)) });
    r.last = now;
    if (step.type === "code") r.code = step.code;
  }, []);

  const recordCode = useCallback(() => {
    if (recorder.current && codeRef.current !== recorder.current.code) record({ wait: 0, type: "code", code: codeRef.current });
  }, [record]);

  // While recording, keep a snapshot of the code each time typing pauses.
  useEffect(() => {
    if (!recording) return;
    const t = setTimeout(recordCode, 700);
    return () => clearTimeout(t);
  }, [code, recording, recordCode]);

  useEffect(() => {
    const controller = new AbortController();
    leaving.current = controller;
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const r = new PyRunner(setPython);
    runner.current = r;
    if (DEMO) {
      setStatus({ source: "written", detail: "Demo · hints written ahead" });
      return () => r.dispose();
    }
    fetch("/api/coach")
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((s) => setStatus(s ?? { source: "written", detail: "Couldn't check for Claude Code, so hints may be the written ones" }));
    return () => r.dispose();
  }, []);

  const tests: RunTest[] = useMemo(
    () => problem.parts.slice(0, unlocked + 1).flatMap((part, i) => part.tests.map((t) => ({ ...t, part: i }))),
    [problem, unlocked],
  );

  const requestHint = useCallback(
    async (level: HintLevel, trigger: HintRequest["trigger"], latest: RunOutcome) => {
      setAsking(true);
      const signal = leaving.current?.signal;
      const req: HintRequest = {
        problemId: problem.id,
        part: unlocked,
        level,
        code: codeRef.current,
        results: latest.results,
        compileError: latest.compileError ?? undefined,
        timedOut: latest.timedOut,
        earlierHints: coachRef.current.filter((m) => m.part === unlocked && !m.replay).map((m) => m.text),
        trigger,
      };
      const written: HintResponse = { hint: problem.parts[unlocked].hints[level - 1], level, source: "written" };
      let res: HintResponse;
      if (DEMO) {
        // The static demo has no server, so the hint comes from the written ladder after a short pause.
        await new Promise((done) => setTimeout(done, 600));
        res = written;
      } else {
        try {
          const r = await fetch("/api/hint", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(req),
            signal,
          });
          if (!r.ok) throw new Error(String(r.status));
          res = await r.json();
        } catch {
          if (signal?.aborted) return;
          res = { ...written, note: "Couldn't reach the coach, so this is a written hint." };
        }
      }
      const shown: SavedHint = { part: unlocked, level, text: res.hint, source: res.source, auto: trigger !== "button", note: res.note };
      setCoach((c) => [...c, shown]);
      const p = loadProgress();
      const pp = problemProgress(p, problem.id, problem.parts.length);
      pp.hints = [...(pp.hints ?? []), shown];
      p.problems[problem.id] = pp;
      saveProgress(p);
      record({ wait: 0, type: "hint", level, text: res.hint, source: res.source, auto: trigger !== "button" });
      setAsking(false);
    },
    [problem, unlocked, record],
  );

  const autoNudge = useCallback(
    (trigger: "repeat-fail" | "idle", latest: RunOutcome) => {
      if (interview || replaying.current || hintLevels[unlocked] > 0) return;
      const key = `${unlocked}:${trigger}`;
      const p = loadProgress();
      const pp = problemProgress(p, problem.id, problem.parts.length);
      if (pp.nudged?.includes(key)) return;
      pp.nudged = [...(pp.nudged ?? []), key];
      p.problems[problem.id] = pp;
      saveProgress(p);
      void requestHint(1, trigger, latest);
    },
    [problem, interview, hintLevels, unlocked, requestHint],
  );

  // Idle trigger: 90 seconds with no edits or runs while the current part is failing.
  useEffect(() => {
    const t = setInterval(() => {
      const failing = results.some((r) => r.part === unlocked && !r.passed) || !!compileError || timedOut;
      if (failing && !running && !asking && Date.now() - lastActive.current > IDLE_MS) autoNudge("idle", { results, compileError, timedOut });
    }, 5000);
    return () => clearInterval(t);
  }, [results, compileError, timedOut, unlocked, running, asking, autoNudge]);

  const recordPass = useCallback(
    (partIdx: number) => {
      const p = loadProgress();
      const pp = problemProgress(p, problem.id, problem.parts.length);
      if (pp.partsDone > partIdx) return 0;
      let gained = partXp(pp.hintLevels[partIdx] ?? 0);
      if (interview) gained += 5;
      const finished = partIdx === problem.parts.length - 1;
      if (finished && pp.hintLevels.every((l) => l === 0)) gained += CLEAN_BONUS;
      pp.partsDone = partIdx + 1;
      pp.xpEarned += gained;
      if (finished) pp.solvedAt = new Date().toISOString();
      pp.code = codeRef.current;
      p.problems[problem.id] = pp;
      p.xp += gained;
      p.days[today()] = (p.days[today()] ?? 0) + 1;
      touchStreak(p);
      for (const t of problem.topics) {
        const s = (p.topics[t] ??= { attempts: 0, hints: 0, solved: 0 });
        s.solved += 1;
        s.hints += pp.hintLevels[partIdx] ?? 0;
      }
      saveProgress(p);
      return gained;
    },
    [problem, interview],
  );

  const run = useCallback(async () => {
    if (!runner.current || running) return;
    const inReplay = replaying.current;
    const runIn = interview ? session : null;
    recordCode();
    record({ wait: 0, type: "run" });
    setRunning(true);
    setResults([]);
    setCompileError(null);
    setTimedOut(false);
    setStdout("");
    setRunNote(null);
    setTab("tests");
    const collected: TestResult[] = [];
    let compile: string | null = null;
    let stopped = false;
    await runner.current.run(codeRef.current, tests, (e) => {
      if (e.type === "test") {
        collected.push(e.result);
        setResults([...collected]);
      } else if (e.type === "compile") {
        compile = e.error;
        setCompileError(e.error);
      } else if (e.type === "stdout") setStdout(e.text);
      else if (e.type === "timeout") {
        stopped = true;
        setTimedOut(true);
        setRunNote(`Stopped after ${e.seconds} seconds. Look for an infinite loop or an approach that's too slow for the big test.`);
      } else if (e.type === "fatal") setRunNote(e.error);
    });
    setRunning(false);
    lastActive.current = Date.now();
    // Repeat-fail trigger, and a line in the history: the same first failure twice in a row.
    const firstFail = compile ? `compile:${compile}` : collected.find((r) => !r.passed)?.name ?? (stopped ? "timeout" : null);
    const same = firstFail !== null && firstFail === lastFailing.current;
    const mark = (after: number): Omit<RunMark, "n"> => ({
      part: unlocked,
      passed: collected.filter((r) => r.passed).length,
      total: tests.length,
      ...(same && { same }),
      ...((compile || stopped) && { stopped: compile ? "error" : "slow" }),
      after,
    });
    if (inReplay) setRuns((all) => addRun(all, mark(coachRef.current.filter((m) => m.replay).length)).map((x, i, l) => (i === l.length - 1 ? { ...x, replay: true } : x)));
    if (!inReplay && (collected.length || compile || stopped)) {
      const p = loadProgress();
      countAttempt(p, problem, unlocked);
      const pp = problemProgress(p, problem.id, problem.parts.length);
      pp.runs = addRun(pp.runs ?? [], mark(pp.hints?.filter((h) => h.part === unlocked).length ?? 0));
      p.problems[problem.id] = pp;
      saveProgress(p);
      setRuns(pp.runs);
      // A run started before the end still counts, even if it finishes after.
      if (runIn) setSession((s) => (s?.startedAt === runIn.startedAt ? recordRun(s, problem.parts, collected, Date.now()) : s));
    }

    const currentTests = tests.filter((t) => t.part === unlocked);
    const currentPassed = !compile && !stopped && currentTests.every((t) => collected.find((r) => r.name === t.name && r.part === t.part)?.passed);
    const earlierBroken = collected.some((r) => r.part < unlocked && !r.passed);

    if (currentPassed && !earlierBroken) {
      lastFailing.current = null;
      if (inReplay) {
        setToast("All tests pass. Exit the replay to try it yourself.");
        setTimeout(() => setToast(null), 4000);
        return;
      }
      const gained = recordPass(unlocked);
      const last = unlocked === problem.parts.length - 1;
      if (gained) {
        setPartsDone(unlocked + 1);
        setToast(last ? `Solved! +${gained} XP` : `Part ${unlocked + 1} done! +${gained} XP. Part ${unlocked + 2} is open.`);
        setTimeout(() => setToast(null), 4000);
      }
      if (!last) setUnlocked(unlocked + 1);
      return;
    }

    if (currentPassed) {
      const last = unlocked === problem.parts.length - 1;
      setRunNote(`Part ${unlocked + 1} passes, but an earlier part is failing again. Fix its red test to ${last ? "finish" : `open part ${unlocked + 2}`}.`);
    }

    if (same) autoNudge("repeat-fail", { results: collected, compileError: compile, timedOut: stopped });
    lastFailing.current = firstFail;
  }, [running, tests, unlocked, problem, interview, session, recordPass, autoNudge, record, recordCode]);

  const runInput = async () => {
    if (!runner.current || running || python !== "ready") return;
    setRunning(true);
    setRan(null);
    const next: Ran = {};
    await runner.current.runInput(codeRef.current, input, (e) => {
      if (e.type === "value") next.value = e.value;
      else if (e.type === "input-error") next.error = e.error;
      else if (e.type === "compile") next.error = `Your code didn't run: ${e.error}`;
      else if (e.type === "stdout") next.printed = e.text;
      else if (e.type === "timeout") next.error = `Stopped after ${e.seconds} seconds.`;
      else if (e.type === "fatal") next.error = e.error;
    });
    setRan(next);
    setRunning(false);
    lastActive.current = Date.now();
  };

  const retryPython = () => {
    setRunNote(null);
    runner.current?.retry();
  };

  const runRef = useRef(run);
  runRef.current = run;

  const playReplay = useCallback(
    async (r: Replay) => {
      flushCode();
      const token = ++replayToken.current;
      const alive = () => replayToken.current === token;
      replaying.current = true;
      setReplay(r);
      setReplayDone(false);
      setCoach((c) => c.filter((m) => !m.replay));
      setRuns([]);
      lastFailing.current = null;
      setTab("tests");
      setResults([]);
      setCompileError(null);
      setTimedOut(false);
      setRunNote(null);
      let current = problem.starter;
      codeRef.current = current;
      setCode(current);
      for (const step of r.steps) {
        await sleep(step.wait);
        if (!alive()) return;
        if (step.type === "code") {
          setView("code");
          for (const frame of typingFrames(current, step.code)) {
            codeRef.current = frame;
            setCode(frame);
            await sleep(TYPE_MS);
            if (!alive()) return;
          }
          current = step.code;
        } else if (step.type === "run") {
          setView("code");
          await sleep(50); // let the last frame render before the run reads it
          await runRef.current();
        } else {
          setCoach((c) => [...c, { part: 0, level: step.level, text: step.text, source: step.source, auto: step.auto, replay: true }]);
          setView("coach");
        }
        if (!alive()) return;
      }
      setReplayDone(true);
    },
    [problem, flushCode],
  );

  const exitReplay = useCallback(() => {
    replayToken.current++;
    replaying.current = false;
    setReplay(null);
    setReplayDone(false);
    setCoach((c) => c.filter((m) => !m.replay));
    setResults([]);
    setCompileError(null);
    setTimedOut(false);
    setRunNote(null);
    setStdout("");
    const saved = problemProgress(loadProgress(), problem.id, problem.parts.length);
    setCode(saved.code ?? problem.starter);
    setRuns(saved.runs ?? []);
    lastFailing.current = null;
    setView("problem");
  }, [problem]);

  // ?replay in the URL starts the replay (the home page links here); ?record starts recording (not in the demo).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("replay") && replayFor) void playReplay(replayFor);
    if (params.has("record") && !DEMO) {
      recorder.current = { last: Date.now(), code: codeRef.current, steps: [] };
      setRecording(true);
    }
    return () => {
      replayToken.current++;
    };
  }, [replayFor, playReplay]);

  const saveRecording = () => {
    const r = recorder.current;
    if (!r) return;
    recordCode();
    const file: Replay = {
      problemId: problem.id,
      kind: "recorded",
      blurb: "A real practice session, with live hints from Claude Code.",
      recordedAt: new Date().toISOString(),
      steps: r.steps,
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2) + "\n"], { type: "application/json" }));
    a.download = `${problem.id}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // The next button hint goes one step past anything already shown, including a free nudge the coach offered.
  const shownLevel = Math.max(0, ...coach.filter((m) => m.part === unlocked && !m.replay).map((m) => m.level));
  const level = Math.max(hintLevels[unlocked] ?? 0, shownLevel);

  const askForHint = () => {
    const next = Math.min(4, level + 1) as HintLevel;
    const p = loadProgress();
    const pp = problemProgress(p, problem.id, problem.parts.length);
    pp.hintLevels[unlocked] = Math.max(pp.hintLevels[unlocked] ?? 0, next);
    p.problems[problem.id] = pp;
    saveProgress(p);
    setHintLevels([...pp.hintLevels]);
    void requestHint(next, "button", { results, compileError, timedOut });
  };

  const beforeMount: BeforeMount = (monaco) => {
    for (const [name, t] of Object.entries(EDITOR_THEMES)) monaco.editor.defineTheme(name, t);
  };

  const onMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => document.getElementById("run-btn")?.click());
  };

  const stopInterview = () => {
    setSession((s) => s && endInterview(s, Date.now()));
    setView("problem");
    setPanes((p) => ({ ...p, left: { ...p.left, folded: false } })); // the summary shows there
    lastActive.current = Date.now(); // so the idle nudge doesn't land on top of the summary
  };
  const toggleInterview = () => {
    if (!interview) {
      setSession(startInterview(problem.parts.length, partsDone, coach.length + (asking ? 1 : 0), Date.now()));
      if (view === "coach") setView("problem");
    } else if (window.confirm("End the interview now and see how you did?")) stopInterview();
  };
  useEffect(() => {
    if (summary.current) bringIntoView(summary.current);
  }, [session?.endedAt]);

  const resetCode = () => {
    if (window.confirm("Replace your code with the starter code?")) edit(problem.starter);
  };

  const solved = partsDone >= problem.parts.length;
  const passCount = results.filter((r) => r.passed).length;
  // Read out by screen readers near the end of an interview and when it ends.
  const interviewNote = interview
    ? { 5: "5 minutes left", 1: "1 minute left" }[minutesLeft]
    : session && `${summarize(session).title}. ${summarize(session).facts}`;
  // Read out by screen readers when a run ends, not once per test.
  const runSummary = running
    ? ""
    : [compileError && "Your code didn't run.", results.length > 0 && `${passCount} passed, ${results.length - passCount} failed.`, runNote]
        .filter(Boolean)
        .join(" ");

  const inputTab = tab === "input" && !replay;
  const runTab = inputTab ? runInput : run;
  // While a replay plays, its own runs and hints show as one list. Otherwise the open part's, or every part's once solved.
  const shownParts = replay
    ? [{ runs: runs.filter((r) => r.replay), hints: coach.filter((m) => m.replay) }]
    : problem.parts
        .map((_, i) => ({ runs: runs.filter((r) => r.part === i && !r.replay), hints: coach.filter((m) => m.part === i && !m.replay) }))
        .filter((_, i) => solved || i === unlocked);
  const replayLevel = Math.max(0, ...coach.filter((m) => m.replay).map((m) => m.level));
  const unseen = view === "coach" ? 0 : Math.max(0, coach.length - seenHints);
  const showTab = (next: typeof tab) => {
    setTab(next);
    if (panes.bottom.folded) setPane("bottom", { ...panes.bottom, folded: false });
  };
  const show = (next: View) => {
    setView(next);
    setSeenHints(coach.length);
    if (next === "code") setTab("tests"); // the code view shows the score, not the other tabs
  };
  const rail = (side: "left" | "right", name: string) => (
    <button className="rail" aria-label={`Show ${name.toLowerCase()}`} aria-expanded={false} onClick={() => setPane(side, { ...panes[side], folded: false })}>
      <Icon name="fold" size={17} />
      <span>{name}</span>
    </button>
  );
  const foldButton = (side: "left" | "right", name: string) => (
    <button className="btn ghost icon-btn small fold" aria-label={`Hide ${name}`} title={`Hide ${name}`} onClick={() => setPane(side, { ...panes[side], folded: true })}>
      <Icon name="fold" size={17} />
    </button>
  );

  return (
    <main
      className={["pad", interview && "interviewing", panes.left.folded && "left-folded", panes.right.folded && "right-folded", panes.bottom.folded && "bottom-folded"].filter(Boolean).join(" ")}
      data-view={view}
      style={{ "--left": `${panes.left.size}px`, "--right": `${panes.right.size}px`, "--bottom": `${panes.bottom.size}px` } as React.CSSProperties}
    >
      <header className="topbar">
        <Link href={allProblems} className="btn ghost back"><Icon name="back" size={17} />All problems</Link>
        <span className="spacer" />
        {recording && (
          <button className="btn" onClick={saveRecording} title="Downloads this session as a replay file">Save recording</button>
        )}
        {replayFor && !replay && !interview && (
          <button className="btn ghost" onClick={() => void playReplay(replayFor)} title="Watch a short session with the coach">
            <Icon name="play" size={15} /><span className="label">Watch a replay</span>
          </button>
        )}
        {interview && (
          <Countdown
            key={session.startedAt}
            deadline={deadlineOf(session)}
            low={LOW_MINUTES}
            onMinute={(left) => {
              setMinutesLeft(left);
              if (left === 0) stopInterview();
            }}
          />
        )}
        <button
          className="btn"
          onClick={toggleInterview}
          disabled={!!replay}
          title={interview ? "Shows how you did" : `Hides the coach and starts a ${INTERVIEW_MINUTES} minute timer`}
        >
          {interview ? "End interview" : <><Icon name="timer" size={16} /><span className="label">Interview mode</span></>}
        </button>
        <ThemeToggle />
      </header>

      <section className="problem-pane" aria-label="Problem">
        {rail("left", "Problem")}
        <div className="scroll">
          {session && !interview && !replay && (
            <InterviewSummary interview={session} parts={problem.parts} onClose={() => setSession(null)} cardRef={summary} />
          )}
          <div className="row">
            <h1>{problem.title}</h1>
            {foldButton("left", "the problem")}
          </div>
          <p className="meta">
            <span className="difficulty">{problem.difficulty}</span> · {problem.topics.map(topicName).join(", ")}
          </p>
          {problem.inspiredBy && <p className="meta small">{problem.inspiredBy}</p>}
          <p>{problem.intro}</p>
          {problem.parts.map((part, i) =>
            i < partsDone ? (
              <details key={i} className="part done">
                <summary>
                  <Icon name="check" size={16} />
                  <h2>{part.title}<span className="sr-only"> (passed)</span></h2>
                  <Icon name="chevron" size={15} />
                </summary>
                <p>{part.prompt}</p>
              </details>
            ) : i <= unlocked ? (
              <div key={i} className="part open">
                <h2>{part.title}</h2>
                <p>{part.prompt}</p>
              </div>
            ) : (
              <div key={i} className="part locked">
                <h2><Icon name="lock" size={15} />{part.title}</h2>
                <p>Opens when the part before it passes.</p>
              </div>
            ),
          )}
        </div>
        <Divider side="left" pane={panes.left} onChange={(p) => setPane("left", p)} />
      </section>

      <section className="work" aria-label="Code and tests">
        <div className="editor">
          <Editor
            height="100%"
            language="python"
            theme={theme}
            beforeMount={beforeMount}
            value={code}
            onMount={onMount}
            loading={<span className="muted small">Loading the editor…</span>}
            onChange={(v) => {
              if (!replaying.current) edit(v ?? "");
            }}
            options={{
              fontSize: 14,
              fontFamily: "var(--font-mono), ui-monospace, Menlo, monospace",
              lineHeight: 22,
              fontLigatures: false,
              padding: { top: 14 },
              renderLineHighlight: "all",
              minimap: { enabled: false },
              overviewRulerLanes: 0,
              scrollbar: { horizontalScrollbarSize: 8, verticalScrollbarSize: 8 },
              quickSuggestions: false,
              suggestOnTriggerCharacters: false,
              wordBasedSuggestions: "off",
              parameterHints: { enabled: false },
              tabSize: 4,
              scrollBeyondLastLine: false,
              readOnly: !!replay,
              automaticLayout: true,
              ariaLabel: "Python code",
            }}
          />
        </div>
        <div className="tests-pane">
          <Divider side="bottom" pane={panes.bottom} onChange={(p) => setPane("bottom", p)} />
          <div className="tests-head">
            <div className="tabs">
              <button aria-pressed={tab === "tests"} onClick={() => showTab("tests")}>
                Tests{" "}
                {results.length > 0 && <span className={`score ${running ? "" : passCount === tests.length ? "ok" : "bad"}`}>{passCount}/{tests.length}</span>}
              </button>
              {!replay && <button aria-pressed={tab === "input"} onClick={() => showTab("input")}>Your input</button>}
              <button aria-pressed={tab === "output"} onClick={() => showTab("output")}>Output</button>
            </div>
            <span className="spacer" />
            {replay ? (
              <>
                <span className="replay-pill">{replayDone ? "Replay finished" : "Replay"}</span>
                <button className="btn ghost" onClick={() => void playReplay(replay)}>Restart</button>
                <button className="btn" onClick={exitReplay}>Exit replay</button>
              </>
            ) : (
              <>
                <button className="btn ghost icon-btn reset" aria-label="Reset code" title="Back to the starter code" onClick={resetCode}><Icon name="reset" size={17} /></button>
                {python === "failed" ? (
                  <button className="btn primary" onClick={retryPython} title="Loads Python again">Try again</button>
                ) : (
                  <button id="run-btn" className="btn primary" onClick={() => void runTab()} disabled={running || python !== "ready"}>
                    {python === "loading" ? "Loading Python…" : running ? "Running…" : inputTab ? "Run input" : "Run tests"}
                    {python === "ready" && !running && <kbd>⌘↵</kbd>}
                  </button>
                )}
              </>
            )}
          </div>
          <div className="tests-body">
            {inputTab ? (
              <OwnInput value={input} onChange={editInput} ran={ran} onRun={() => void runInput()} />
            ) : tab === "output" ? (
              <pre className="stdout">{stdout || "What your code prints during the tests shows up here."}</pre>
            ) : (
              <div className="results">
                {compileError && <div className="fail">Your code didn't run: {compileError}</div>}
                {runNote && <div className="fail">{runNote}</div>}
                {python === "failed" && !runNote && <div className="fail">{NOT_RUNNING}</div>}
                {!results.length && !compileError && !runNote && !running && python !== "failed" && (
                  <p className="muted small">Run the tests to check the open parts. Earlier parts are re-checked too.</p>
                )}
                <Results tests={tests} results={results} running={running} multipart={problem.parts.length > 1} />
              </div>
            )}
          </div>
        </div>
      </section>

      {!interview && (
        <aside className="coach-pane" aria-label="Coach">
          {rail("right", "Coach")}
          <Divider side="right" pane={panes.right} onChange={(p) => setPane("right", p)} />
          <CoachPanel
            parts={shownParts}
            level={replay ? replayLevel : level}
            status={status ? status.detail : "Checking…"}
            solved={solved}
            asking={asking}
            replayNote={
              !replay
                ? null
                : replay.kind === "recorded"
                  ? "Replaying a recorded session. These are the hints the coach gave live."
                  : "Replaying a scripted session. The hints are this problem's written ones, the same ones the demo gives you."
            }
            onAsk={askForHint}
            fold={foldButton("right", "the coach")}
          />
        </aside>
      )}

      <nav className="dock" aria-label="Panels">
        {VIEWS.filter((v) => !interview || v.view !== "coach").map(({ view: v, name, icon }) => (
          <button key={v} aria-pressed={view === v} onClick={() => show(v)}>
            {icon ? <Icon name={icon} size={20} /> : <Mascot size={20} />}
            {name}
            {v === "coach" && unseen > 0 && <span className="new">{unseen}<span className="sr-only"> new</span></span>}
          </button>
        ))}
      </nav>
      <div className="sr-only" role="status">{runSummary}</div>
      <div className="sr-only" role="status">{interviewNote}</div>
      <div className="toast-area" role="status">{toast && <div className="toast"><Icon name="check" size={16} />{toast}</div>}</div>
    </main>
  );
}
