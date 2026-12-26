"use client";
import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mascot } from "./Mascot.tsx";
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
  HINT_COST,
  countAttempt,
  loadProgress,
  partXp,
  problemProgress,
  restoreHints,
  saveProgress,
  today,
  touchStreak,
  type CoachMsg as SavedHint,
} from "@/lib/progress.ts";
import {
  HINT_LEVEL_NAMES,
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

/** What the coach is told about the last run. */
type RunOutcome = { results: TestResult[]; compileError: string | null; timedOut: boolean };

type CoachStatus = { source: "claude-code" | "written"; detail: string };

const IDLE_MS = 90_000;
const TYPE_MS = 28;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

function bringIntoView(el: Element) {
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
}

/**
 * On a phone the prompt, coach and editor stack in one column, so a replay would type and get hints off screen.
 * There, bring whatever the replay is acting on into view. Wide screens show everything at once and never scroll.
 */
function follow(el: Element | null | undefined) {
  if (!el || !window.matchMedia("(max-width: 860px)").matches) return;
  const r = el.getBoundingClientRect();
  if (r.top >= 0 && r.bottom <= window.innerHeight) return;
  bringIntoView(el);
}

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
  const [tab, setTab] = useState<"tests" | "console">("tests");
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
  const workPane = useRef<HTMLElement>(null);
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
    setCoach(restoreHints(problem, pp));
  }, [problem]);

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
    if (!inReplay && (collected.length || compile || stopped)) {
      const p = loadProgress();
      if (countAttempt(p, problem, unlocked)) saveProgress(p);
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

    // Repeat-fail trigger: the same first failure twice in a row.
    const firstFail = compile ? `compile:${compile}` : collected.find((r) => !r.passed)?.name ?? (stopped ? "timeout" : null);
    if (firstFail && firstFail === lastFailing.current) autoNudge("repeat-fail", { results: collected, compileError: compile, timedOut: stopped });
    lastFailing.current = firstFail;
  }, [running, tests, unlocked, problem, interview, session, recordPass, autoNudge, record, recordCode]);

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
          follow(workPane.current);
          for (const frame of typingFrames(current, step.code)) {
            codeRef.current = frame;
            setCode(frame);
            await sleep(TYPE_MS);
            if (!alive()) return;
          }
          current = step.code;
        } else if (step.type === "run") {
          follow(workPane.current);
          await sleep(50); // let the last frame render before the run reads it
          await runRef.current();
        } else {
          setCoach((c) => [...c, { part: 0, level: step.level, text: step.text, source: step.source, auto: step.auto, replay: true }]);
          await sleep(50); // let the bubble render before scrolling to it
          follow(Array.from(document.querySelectorAll(".coach .bubble")).at(-1));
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
    const saved = problemProgress(loadProgress(), problem.id, problem.parts.length).code;
    setCode(saved ?? problem.starter);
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

  // A dark editor theme in the app's own ink, indigo and coral.
  const beforeMount: BeforeMount = (monaco) => {
    monaco.editor.defineTheme("whiteboard", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "a9abff" },
        { token: "string", foreground: "ffb59e" },
        { token: "number", foreground: "7fdcb4" },
        { token: "comment", foreground: "7c7fa6", fontStyle: "italic" },
        { token: "type", foreground: "7fdcb4" },
      ],
      colors: {
        "editor.background": "#12132a",
        "editor.lineHighlightBackground": "#1a1c3a",
        "editor.lineHighlightBorder": "#1a1c3a",
        "editorLineNumber.foreground": "#44476e",
        "editorLineNumber.activeForeground": "#c9cbe6",
        "editor.selectionBackground": "#3a3e8a",
        "editorCursor.foreground": "#ff7a59",
        "editorIndentGuide.background1": "#23264a",
        "editorIndentGuide.activeBackground1": "#4b4fd6",
        "editorBracketHighlight.foreground1": "#c9cbe6",
        "editorBracketHighlight.foreground2": "#a9abff",
        "editorBracketHighlight.foreground3": "#ffb59e",
      },
    });
  };

  const onMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => document.getElementById("run-btn")?.click());
  };

  const stopInterview = () => {
    setSession((s) => s && endInterview(s, Date.now()));
    lastActive.current = Date.now(); // so the idle nudge doesn't land on top of the summary
  };
  const toggleInterview = () => {
    if (!interview) setSession(startInterview(problem.parts.length, coach.length + (asking ? 1 : 0), Date.now()));
    else if (window.confirm("End the interview now and see how you did?")) stopInterview();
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

  return (
    <main className="pad">
      <section className="prompt-pane">
        <div className="pane-head">
          <Link href="/" className="muted small">← All problems</Link>
          <div className="head-actions">
            {recording && (
              <button className="btn small coral" onClick={saveRecording} title="Downloads this session as a replay file">
                ● Save recording
              </button>
            )}
            {replayFor && !replay && !interview && (
              <button className="btn small" onClick={() => void playReplay(replayFor)} title="Watch a short session with the coach">
                ▶ Watch a replay
              </button>
            )}
            <button
              className={`btn small ${interview ? "coral" : ""}`}
              onClick={toggleInterview}
              disabled={!!replay}
              title={interview ? "Ends the interview and shows how you did" : `Hides the coach and starts a ${INTERVIEW_MINUTES} minute timer`}
            >
              Interview mode{" "}
              {interview && (
                <Countdown
                  key={session.startedAt}
                  deadline={deadlineOf(session)}
                  onMinute={(left) => {
                    setMinutesLeft(left);
                    if (left === 0) stopInterview();
                  }}
                />
              )}
            </button>
          </div>
        </div>
        {session && !interview && !replay && (
          <InterviewSummary interview={session} parts={problem.parts} onClose={() => setSession(null)} cardRef={summary} />
        )}
        <h1>{problem.title}</h1>
        <p className="muted small">
          {problem.difficulty} · {problem.topics.join(" · ")}
        </p>
        <p>{problem.intro}</p>

        {problem.parts.map((part, i) => {
          const state = i < partsDone ? "done" : i <= unlocked ? "open" : "locked";
          return (
            <div key={i} className={`part ${state}`}>
              <h3>
                {state === "done" ? "✓ " : state === "locked" ? "🔒 " : ""}
                {part.title}
              </h3>
              {state === "locked" ? (
                <p className="muted small">Opens when the part before it passes.</p>
              ) : (
                <p>{part.prompt}</p>
              )}
            </div>
          );
        })}

        {!interview && (
          <div className="coach">
            <div className="coach-head">
              <Mascot size={34} mood={solved ? "cheer" : "calm"} />
              <div>
                <strong>Coach</strong>
                <div className="muted tiny">{status ? status.detail : "Checking…"}</div>
              </div>
            </div>
            {replay && (
              <p className="tiny replay-note">
                {replay.kind === "recorded"
                  ? "Replaying a recorded session. These are the hints the coach gave live."
                  : "Replaying a scripted session. The hints are this problem's written ladder, the same ones the demo gives you."}
              </p>
            )}
            {!replay && coach.filter((m) => m.part === unlocked || solved).length === 0 && (
              <p className="muted small">
                I'll stay quiet while you work. Ask for a hint any time, or I'll offer a nudge if the same test fails twice or you pause for a while.
              </p>
            )}
            <div className="hints" role="log" aria-label="Hints">
              {coach
                .filter((m) => (replay ? m.replay : !m.replay && (m.part === unlocked || solved)))
                .map((m, i) => (
                  <div key={i} className="bubble">
                    <div className="tiny muted">
                      {m.auto ? "Noticed you might be stuck · " : ""}
                      {HINT_LEVEL_NAMES[m.level]}
                      {m.source === "claude-code" ? " · live" : " · written"}
                    </div>
                    <p>{m.text}</p>
                    {m.note && <div className="tiny muted">{m.note}</div>}
                  </div>
                ))}
            </div>
            {!solved && !replay && (
              <button className="btn" onClick={askForHint} disabled={asking || level >= 4}>
                {asking
                  ? "Thinking…"
                  : level >= 4
                    ? "That's the whole ladder for this part"
                    : `Hint: ${HINT_LEVEL_NAMES[(level + 1) as HintLevel]} (−${HINT_COST} XP)`}
              </button>
            )}
          </div>
        )}
      </section>

      <section className="work-pane" ref={workPane}>
        <div className="editor-head">
          <span className="lang">Python 3</span>
          <span className="muted tiny">{{ loading: "Loading Python…", ready: "Python ready", failed: "Python isn't running" }[python]}</span>
          <span className="spacer" />
          {replay ? (
            <>
              <span className="replay-pill">{replayDone ? "Replay finished" : "▶ Replay"}</span>
              <button className="btn small ghost" onClick={() => void playReplay(replay)}>Restart</button>
              <button className="btn small" onClick={exitReplay}>Exit replay</button>
            </>
          ) : (
            <>
              <button className="btn small ghost" onClick={resetCode}>Reset</button>
              {python === "failed" ? (
                <button className="btn primary" onClick={retryPython} title="Loads Python again">Try again</button>
              ) : (
                <button id="run-btn" className="btn primary" onClick={run} disabled={running || python !== "ready"}>
                  {running ? "Running…" : "Run tests"} <span className="tiny kbd">⌘↵</span>
                </button>
              )}
            </>
          )}
        </div>
        <div className="editor">
          <Editor
            height="100%"
            language="python"
            theme="whiteboard"
            beforeMount={beforeMount}
            value={code}
            onMount={onMount}
            onChange={(v) => {
              if (!replaying.current) edit(v ?? "");
            }}
            options={{
              fontSize: 14,
              fontFamily: "var(--font-mono), ui-monospace, Menlo, monospace",
              lineHeight: 22,
              fontLigatures: false,
              padding: { top: 6 },
              renderLineHighlight: "all",
              minimap: { enabled: false },
              quickSuggestions: false,
              suggestOnTriggerCharacters: false,
              wordBasedSuggestions: "off",
              parameterHints: { enabled: false },
              tabSize: 4,
              scrollBeyondLastLine: false,
              readOnly: !!replay,
              automaticLayout: true,
            }}
          />
        </div>
        <div className="console">
          <div className="tabs">
            <button className={tab === "tests" ? "on" : ""} aria-pressed={tab === "tests"} onClick={() => setTab("tests")}>
              Tests {results.length ? `${passCount}/${tests.length}` : ""}
            </button>
            <button className={tab === "console" ? "on" : ""} aria-pressed={tab === "console"} onClick={() => setTab("console")}>
              Output
            </button>
          </div>
          {tab === "tests" ? (
            <div className="results">
              {compileError && <div className="fail">Your code didn't run: {compileError}</div>}
              {runNote && <div className="fail">{runNote}</div>}
              {python === "failed" && !runNote && <div className="fail">{NOT_RUNNING}</div>}
              {!results.length && !compileError && !runNote && python !== "failed" && (
                <p className="muted small">Run the tests to check the open parts. Earlier parts are re-checked too.</p>
              )}
              {tests.map((t) => {
                const r = results.find((x) => x.name === t.name && x.part === t.part);
                return (
                  <div key={`${t.part}-${t.name}`} className={`result ${r ? (r.passed ? "pass" : "fail") : ""}`}>
                    <span className="mark">{r ? (r.passed ? "✓" : "✗") : "·"}</span>
                    <span>
                      {problem.parts.length > 1 ? `Part ${t.part + 1}: ` : ""}
                      {t.name}
                    </span>
                    {r?.error && <code>{r.error}</code>}
                  </div>
                );
              })}
            </div>
          ) : (
            <pre className="stdout">{stdout || "print() output shows up here."}</pre>
          )}
        </div>
      </section>
      <div className="sr-only" role="status">{runSummary}</div>
      <div className="sr-only" role="status">{interviewNote}</div>
      <div className="toast-area" role="status">{toast && <div className="toast">{toast}</div>}</div>
    </main>
  );
}
