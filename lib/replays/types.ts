import type { HintLevel, HintResponse } from "../types.ts";

/** One step of a replay. `wait` is how long to pause, in milliseconds, before the step plays. */
export type ReplayStep =
  | { wait: number; type: "code"; code: string }
  | { wait: number; type: "run" }
  | { wait: number; type: "hint"; level: HintLevel; text: string; source: HintResponse["source"]; auto: boolean };

export type Replay = {
  problemId: string;
  /** scripted: written for the demo, with hints from the written ladder. recorded: saved from a real session. */
  kind: "scripted" | "recorded";
  /** One line shown on the home page card. */
  blurb: string;
  recordedAt?: string;
  steps: ReplayStep[];
};
