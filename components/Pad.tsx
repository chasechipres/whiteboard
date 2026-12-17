"use client";
import Editor, { type OnMount } from "@monaco-editor/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mascot } from "./Mascot.tsx";
import { PyRunner, type RunTest } from "@/lib/runner.ts";
import { DEMO } from "@/lib/site.ts";
import {
  CLEAN_BONUS,
  HINT_COST,
  loadProgress,
  partXp,
  problemProgress,
  saveProgress,
  today,
  touchStreak,
} from "@/lib/progress.ts";
import {
  HINT_LEVEL_NAMES,
  type HintLevel,
  type HintRequest,
  type HintResponse,
  type Problem,
  type TestResult,
} from "@/lib/types.ts";

type CoachMsg = {
  part: number;
  level: HintLevel;
  text: string;
  source: HintResponse["source"];
  auto: boolean;
  note?: string;
};

type CoachStatus = { source: "claude-code" | "written"; detail: string };

const IDLE_MS = 90_000;
const INTERVIEW_MINUTES = 45;

export function Pad({ problem }: { problem: Problem }) {
  const runner = useRef<PyRunner | null>(null);
  const [pyReady, setPyReady] = useState(false);
  const [code, setCode] = useState(problem.starter);
  const [unlocked, setUnlocked] = useState(0); // index of the current (highest open) part
  const [partsDone, setPartsDone] = useState(0);
  const [hintLevels, setHintLevels] = useState<number[]>(() => problem.parts.map(() => 0));
  const [results, setResults] = useState<TestResult[]>([]);
  const [compileError, setCompileError] = useState<string | null>(null);
  const [stdout, setStdout] = useState("");
  const [runNote, setRunNote] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<"tests" | "console">("tests");
  const [coach, setCoach] = useState<CoachMsg[]>([]);
  const [asking, setAsking] = useState(false);
  const [status, setStatus] = useState<CoachStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [interview, setInterview] = useState(false);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  const lastEdit = useRef(Date.now());
  const lastFailing = useRef<string | null>(null);
  const autoUsed = useRef<Set<string>>(new Set());
  const codeRef = useRef(code);
  codeRef.current = code;

  // Load saved progress and code for this problem.
  useEffect(() => {
    const p = loadProgress();
    const pp = problemProgress(p, problem.id, problem.parts.length);
    if (pp.code) setCode(pp.code);
    setPartsDone(pp.partsDone);
    setUnlocked(Math.min(pp.partsDone, problem.parts.length - 1));
    setHintLevels(pp.hintLevels);
  }, [problem]);

  // Save code as you type (debounced).
  useEffect(() => {
    const t = setTimeout(() => {
      const p = loadProgress();
      const pp = problemProgress(p, problem.id, problem.parts.length);
      pp.code = code;
      p.problems[problem.id] = pp;
      saveProgress(p);
    }, 800);
    return () => clearTimeout(t);
  }, [code, problem]);

  useEffect(() => {
    const r = new PyRunner();
    r.onReady = () => setPyReady(true);
    runner.current = r;
    if (DEMO) {
      setStatus({ source: "written", detail: "Demo: hints written ahead. Live hints run through Claude Code locally." });
      return () => r.dispose();
    }
    fetch("/api/coach")
      .then((res) => (res.ok ? res.json() : null))
      .then((s) => setStatus(s ?? { source: "written", detail: "Using hints written ahead" }))
      .catch(() => setStatus({ source: "written", detail: "Using hints written ahead" }));
    return () => r.dispose();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const tests: RunTest[] = useMemo(
    () => problem.parts.slice(0, unlocked + 1).flatMap((part, i) => part.tests.map((t) => ({ ...t, part: i }))),
    [problem, unlocked],
  );

  const requestHint = useCallback(
    async (level: HintLevel, trigger: HintRequest["trigger"], latest: TestResult[]) => {
      setAsking(true);
      const req: HintRequest = { problemId: problem.id, part: unlocked, level, code: codeRef.current, results: latest, trigger };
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
          });
          if (!r.ok) throw new Error(String(r.status));
          res = await r.json();
        } catch {
          res = written;
        }
      }
      setCoach((c) => [...c, { part: unlocked, level, text: res.hint, source: res.source, auto: trigger !== "button", note: res.note }]);
      setAsking(false);
    },
    [problem, unlocked],
  );

  const autoNudge = useCallback(
    (trigger: "repeat-fail" | "idle", latest: TestResult[]) => {
      if (interview || hintLevels[unlocked] > 0) return;
      const key = `${unlocked}:${trigger}`;
      if (autoUsed.current.has(key)) return;
      autoUsed.current.add(key);
      void requestHint(1, trigger, latest);
    },
    [interview, hintLevels, unlocked, requestHint],
  );

  // Idle trigger: 90 seconds with no edits while the current part is failing.
  useEffect(() => {
    const t = setInterval(() => {
      const failing = results.some((r) => r.part === unlocked && !r.passed) || !!compileError;
      if (failing && !running && !asking && Date.now() - lastEdit.current > IDLE_MS) autoNudge("idle", results);
    }, 5000);
    return () => clearInterval(t);
  }, [results, compileError, unlocked, running, asking, autoNudge]);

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
        s.attempts += 1;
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
    setRunning(true);
    setResults([]);
    setCompileError(null);
    setStdout("");
    setRunNote(null);
    setTab("tests");
    const collected: TestResult[] = [];
    let compile: string | null = null;
    let timedOut = false;
    await runner.current.run(codeRef.current, tests, (e) => {
      if (e.type === "test") {
        collected.push(e.result);
        setResults([...collected]);
      } else if (e.type === "compile") {
        compile = e.error;
        setCompileError(e.error);
      } else if (e.type === "stdout") setStdout(e.text);
      else if (e.type === "timeout") {
        timedOut = true;
        setRunNote(`Stopped after ${e.seconds} seconds. Look for an infinite loop or an approach that's too slow for the big test.`);
      } else if (e.type === "fatal") setRunNote(e.error);
    });
    setRunning(false);

    const currentTests = tests.filter((t) => t.part === unlocked);
    const currentPassed = !compile && !timedOut && currentTests.every((t) => collected.find((r) => r.name === t.name && r.part === t.part)?.passed);
    const earlierBroken = collected.some((r) => r.part < unlocked && !r.passed);

    if (currentPassed && !earlierBroken) {
      lastFailing.current = null;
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

    // Repeat-fail trigger: the same first failure twice in a row.
    const firstFail = compile ? `compile:${compile}` : collected.find((r) => !r.passed)?.name ?? (timedOut ? "timeout" : null);
    if (firstFail && firstFail === lastFailing.current) autoNudge("repeat-fail", collected);
    lastFailing.current = firstFail;
  }, [running, tests, unlocked, problem, recordPass, autoNudge]);

  const askForHint = () => {
    const next = Math.min(4, (hintLevels[unlocked] ?? 0) + 1) as HintLevel;
    const p = loadProgress();
    const pp = problemProgress(p, problem.id, problem.parts.length);
    pp.hintLevels[unlocked] = Math.max(pp.hintLevels[unlocked] ?? 0, next);
    p.problems[problem.id] = pp;
    saveProgress(p);
    setHintLevels([...pp.hintLevels]);
    void requestHint(next, "button", results);
  };

  const onMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => document.getElementById("run-btn")?.click());
  };

  const toggleInterview = () => {
    if (interview) {
      setInterview(false);
      setDeadline(null);
    } else {
      setInterview(true);
      setDeadline(Date.now() + INTERVIEW_MINUTES * 60_000);
    }
  };

  const resetCode = () => {
    if (window.confirm("Replace your code with the starter code?")) setCode(problem.starter);
  };

  const left = deadline ? Math.max(0, deadline - now) : 0;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  const level = hintLevels[unlocked] ?? 0;
  const solved = partsDone >= problem.parts.length;
  const passCount = results.filter((r) => r.passed).length;

  return (
    <main className="pad">
      <section className="prompt-pane">
        <div className="pane-head">
          <Link href="/" className="muted small">← All problems</Link>
          <button className={`btn small ${interview ? "coral" : ""}`} onClick={toggleInterview} title="Hides the coach and starts a 45 minute timer">
            {interview ? `Interview mode ${mm}:${ss}` : "Interview mode"}
          </button>
        </div>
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
            {coach.filter((m) => m.part === unlocked || solved).length === 0 && (
              <p className="muted small">
                I'll stay quiet while you work. Ask for a hint any time, or I'll offer a nudge if the same test fails twice or you pause for a while.
              </p>
            )}
            {coach
              .filter((m) => m.part === unlocked || solved)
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
            {!solved && (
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

      <section className="work-pane">
        <div className="editor-head">
          <span className="lang">Python 3</span>
          <span className="muted tiny">{pyReady ? "Python ready" : "Loading Python…"}</span>
          <span className="spacer" />
          <button className="btn small ghost" onClick={resetCode}>Reset</button>
          <button id="run-btn" className="btn primary" onClick={run} disabled={running}>
            {running ? "Running…" : "Run tests"} <span className="tiny">⌘↵</span>
          </button>
        </div>
        <div className="editor">
          <Editor
            height="100%"
            language="python"
            theme="vs-dark"
            value={code}
            onMount={onMount}
            onChange={(v) => {
              setCode(v ?? "");
              lastEdit.current = Date.now();
            }}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              quickSuggestions: false,
              suggestOnTriggerCharacters: false,
              wordBasedSuggestions: "off",
              parameterHints: { enabled: false },
              tabSize: 4,
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>
        <div className="console">
          <div className="tabs">
            <button className={tab === "tests" ? "on" : ""} onClick={() => setTab("tests")}>
              Tests {results.length ? `${passCount}/${tests.length}` : ""}
            </button>
            <button className={tab === "console" ? "on" : ""} onClick={() => setTab("console")}>
              Output
            </button>
          </div>
          {tab === "tests" ? (
            <div className="results">
              {compileError && <div className="fail">Your code didn't run: {compileError}</div>}
              {runNote && <div className="fail">{runNote}</div>}
              {!results.length && !compileError && !runNote && (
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
      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}
