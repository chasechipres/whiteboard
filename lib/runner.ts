"use client";
import { withBase } from "./site.ts";
import type { TestResult } from "./types.ts";

export type RunEvent =
  | { type: "test"; result: TestResult }
  | { type: "compile"; error: string }
  | { type: "stdout"; text: string }
  /** What the "Your input" tab's last line came to. Null when it had no value, like an assignment. */
  | { type: "value"; value: string | null }
  | { type: "input-error"; error: string }
  | { type: "timeout"; seconds: number }
  | { type: "fatal"; error: string }
  | { type: "done" };

/** Everything a run of the tests came to. */
export type RunOutcome = { results: TestResult[]; compileError: string | null; timedOut: boolean; stdout: string; note: string | null };
export const NO_RUN: RunOutcome = { results: [], compileError: null, timedOut: false, stdout: "", note: null };

/** The outcome so far, with one more event read into it. */
export function readRun(o: RunOutcome, e: RunEvent): RunOutcome {
  if (e.type === "test") return { ...o, results: [...o.results, e.result] };
  if (e.type === "compile") return { ...o, compileError: e.error };
  if (e.type === "stdout") return { ...o, stdout: e.text };
  if (e.type === "timeout") return { ...o, timedOut: true, note: `Stopped after ${e.seconds} seconds. Look for an infinite loop or an approach that's too slow for the big test.` };
  if (e.type === "fatal") return { ...o, note: e.error };
  return o;
}

/** What the coach counts as the failure: an error, the first failing test, or running out of time. Null if all is well. */
export const firstFailure = (o: RunOutcome) =>
  o.compileError ? `compile:${o.compileError}` : o.results.find((r) => !r.passed)?.name ?? (o.timedOut ? "timeout" : null);

export type RunTest = { name: string; code: string; part: number };

export type PyStatus = "loading" | "ready" | "failed";

const TIME_LIMIT_S = 8;
export const NOT_RUNNING = "Python isn't running, so the tests can't either. Check your connection, then press Try again.";

/** Owns the Pyodide web worker. Restarts it when a run goes over the time limit. */
export class PyRunner {
  private worker: Worker | null = null;
  private nextId = 1;
  private disposed = false;
  /** Ends the wait of whatever is running or waiting for Python, with an error. */
  private pending = new Set<(error: string) => void>();
  private waiting = new Set<() => void>();
  status: PyStatus = "loading";
  private onStatus?: (s: PyStatus) => void;

  constructor(onStatus?: (s: PyStatus) => void) {
    this.onStatus = onStatus;
    this.spawn();
  }

  private setStatus(s: PyStatus) {
    this.status = s;
    this.onStatus?.(s);
  }

  private spawn() {
    if (this.disposed) return;
    this.setStatus("loading");
    const worker = new Worker(withBase("/runner/py-worker.js"));
    this.worker = worker;
    const fail = () => {
      if (this.worker !== worker || this.disposed) return;
      worker.terminate();
      this.worker = null;
      this.setStatus("failed");
      for (const reject of [...this.pending]) reject(NOT_RUNNING);
    };
    worker.addEventListener("message", (e) => {
      if (this.worker !== worker) return;
      if (e.data?.type === "ready") {
        this.setStatus("ready");
        for (const go of [...this.waiting]) go();
      } else if (e.data?.type === "fatal" && e.data.id === undefined) fail();
    });
    // Fires when the worker's own script, or the Pyodide script it imports, can't be fetched or crashes.
    worker.addEventListener("error", fail);
  }

  /** Loads Python again after it failed. */
  retry() {
    if (this.status === "failed" && !this.disposed) this.spawn();
  }

  /** Runs the tests. */
  run(code: string, tests: RunTest[], onEvent: (e: RunEvent) => void) {
    return this.send({ code, tests }, onEvent);
  }

  /** Runs lines typed by the user after their code. */
  runInput(code: string, input: string, onEvent: (e: RunEvent) => void) {
    return this.send({ code, input }, onEvent);
  }

  /** Waits for Python first if it's still loading; the time limit starts once it's ready. */
  private send(work: { code: string; tests?: RunTest[]; input?: string }, onEvent: (e: RunEvent) => void): Promise<void> {
    const id = this.nextId++;
    return new Promise((resolve) => {
      let worker: Worker | null = null;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const finish = () => {
        clearTimeout(timer);
        worker?.removeEventListener("message", listener);
        this.pending.delete(reject);
        this.waiting.delete(start);
        resolve();
      };
      const reject = (error: string) => {
        onEvent({ type: "fatal", error });
        finish();
      };
      const listener = (e: MessageEvent) => {
        const d = e.data;
        if (d?.id !== id) return;
        if (d.type === "test") onEvent({ type: "test", result: { name: d.name, part: d.part, passed: d.passed, error: d.error, input: d.input, expected: d.expected, got: d.got } });
        else if (d.type === "compile") onEvent({ type: "compile", error: d.error });
        else if (d.type === "stdout") onEvent({ type: "stdout", text: d.text });
        else if (d.type === "value") onEvent({ type: "value", value: d.value });
        else if (d.type === "input-error") onEvent({ type: "input-error", error: d.error });
        else if (d.type === "fatal") reject(d.error);
        else if (d.type === "done") {
          onEvent({ type: "done" });
          finish();
        }
      };
      const start = () => {
        this.waiting.delete(start);
        worker = this.worker!;
        timer = setTimeout(() => {
          onEvent({ type: "timeout", seconds: TIME_LIMIT_S });
          worker?.terminate();
          finish();
          this.spawn();
        }, TIME_LIMIT_S * 1000);
        worker.addEventListener("message", listener);
        worker.postMessage({ id, ...work });
      };

      this.pending.add(reject);
      if (this.status === "failed") reject(NOT_RUNNING);
      else if (this.status === "ready") start();
      else this.waiting.add(start);
    });
  }

  dispose() {
    this.disposed = true;
    this.worker?.terminate();
    this.worker = null;
  }
}
