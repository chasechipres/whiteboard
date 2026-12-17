"use client";
import { withBase } from "./site.ts";
import type { TestResult } from "./types.ts";

export type RunEvent =
  | { type: "test"; result: TestResult }
  | { type: "compile"; error: string }
  | { type: "stdout"; text: string }
  | { type: "timeout"; seconds: number }
  | { type: "fatal"; error: string }
  | { type: "done" };

export type RunTest = { name: string; code: string; part: number };

const TIME_LIMIT_S = 8;

/** Owns the Pyodide web worker. Restarts it when a run goes over the time limit. */
export class PyRunner {
  private worker: Worker | null = null;
  private nextId = 1;
  ready = false;
  onReady?: () => void;

  constructor() {
    this.spawn();
  }

  private spawn() {
    this.ready = false;
    this.worker = new Worker(withBase("/runner/py-worker.js"));
    this.worker.addEventListener("message", (e) => {
      if (e.data?.type === "ready") {
        this.ready = true;
        this.onReady?.();
      }
    });
  }

  run(code: string, tests: RunTest[], onEvent: (e: RunEvent) => void): Promise<void> {
    const id = this.nextId++;
    const worker = this.worker!;
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        worker.removeEventListener("message", listener);
        resolve();
      };
      const timer = setTimeout(() => {
        onEvent({ type: "timeout", seconds: TIME_LIMIT_S });
        worker.terminate();
        this.spawn();
        finish();
      }, TIME_LIMIT_S * 1000 + 15_000 * Number(!this.ready));
      const listener = (e: MessageEvent) => {
        const d = e.data;
        if (d?.id !== id) return;
        if (d.type === "test") onEvent({ type: "test", result: { name: d.name, part: d.part, passed: d.passed, error: d.error } });
        else if (d.type === "compile") onEvent({ type: "compile", error: d.error });
        else if (d.type === "stdout") onEvent({ type: "stdout", text: d.text });
        else if (d.type === "fatal") {
          onEvent({ type: "fatal", error: d.error });
          finish();
        } else if (d.type === "done") {
          onEvent({ type: "done" });
          finish();
        }
      };
      worker.addEventListener("message", listener);
      worker.postMessage({ id, code, tests });
    });
  }

  dispose() {
    this.worker?.terminate();
  }
}
