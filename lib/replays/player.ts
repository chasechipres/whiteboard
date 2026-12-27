// Plays a replay on its own clock, so it can pause and go to any moment, backwards as well as forwards. Everything on
// show is worked out from that moment. Nothing here touches the visitor's own code, runs or hints.
import { addRun, markRun, type CoachMsg, type RunMark } from "../progress.ts";
import { NO_RUN, firstFailure, type RunOutcome } from "../runner.ts";
import { HINT_LEVEL_NAMES, type Problem } from "../types.ts";
import type { Replay, ReplayStep } from "./types.ts";
import { typingFrames } from "./typing.ts";

/** One tick of the clock, and how long each typing frame stays. */
export const TICK_MS = 28;
/** How long a run shows as running, so running the same code again is something you can see. */
const RUN_MS = 400;

export type Beat = { step: ReplayStep; start: number; end: number; frames: string[]; /** The code once the step is over. */ code: string };

/** What the page shows at a moment, apart from the code, which changes with every typing frame. */
export type Scene = {
  /** How many steps have started. */
  count: number;
  name: string;
  running: boolean;
  outcome: RunOutcome;
  runs: RunMark[];
  hints: CoachMsg[];
};

function beatsOf(replay: Replay, starter: string): Beat[] {
  let code = starter;
  let end = 0;
  return replay.steps.map((step) => {
    const frames = step.type === "code" ? typingFrames(code, step.code) : [];
    if (step.type === "code") code = step.code;
    const start = end + step.wait;
    end = start + (step.type === "run" ? RUN_MS : frames.length * TICK_MS);
    return { step, start, end, frames, code };
  });
}

export class Player {
  readonly replay: Replay;
  readonly beats: Beat[];
  readonly length: number;
  at = 0;
  playing = false;
  scene: Scene;
  private problem: Problem;
  private onFinish: () => void;
  private outcomes = new Map<Beat, RunOutcome>();
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(replay: Replay, problem: Problem, onFinish = () => {}) {
    this.replay = replay;
    this.problem = problem;
    this.onFinish = onFinish;
    this.beats = beatsOf(replay, problem.starter);
    this.length = this.beats.at(-1)?.end ?? 0;
    this.scene = this.look();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  private changed() {
    for (const listener of this.listeners) listener();
  }

  play() {
    if (this.at >= this.length) this.go(0);
    this.playing = true;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.changed();
  }

  pause() {
    clearInterval(this.timer);
    this.playing = false;
    this.changed();
  }

  /** Goes to a moment and stops there. */
  seek(at: number) {
    this.go(at);
    this.pause();
  }

  /** Finishes the step on show or goes on to the next one, or goes back to how things were after the step before. */
  step(by: 1 | -1) {
    this.seek(by > 0 ? this.beats.find((b) => b.end > this.at)?.end ?? this.at : this.beats[this.scene.count - 2]?.end ?? 0);
  }

  /** The first run whose result isn't known yet. */
  nextRun() {
    return this.beats.find((b) => b.step.type === "run" && !this.outcomes.has(b));
  }

  report(run: Beat, outcome: RunOutcome) {
    this.outcomes.set(run, outcome);
    this.scene = this.look();
    this.changed();
  }

  get code() {
    const beat = this.beats.filter((b) => b.start <= this.at).at(-1);
    if (!beat) return this.problem.starter;
    return beat.frames[Math.floor((this.at - beat.start) / TICK_MS)] ?? beat.code;
  }

  private tick() {
    const waitingFor = this.nextRun();
    if (waitingFor && waitingFor.end <= this.at) return;
    if (this.at >= this.length) {
      this.pause();
      this.onFinish();
      return;
    }
    this.go(this.at + TICK_MS);
    this.changed();
  }

  private go(to: number) {
    const crossed = (at: number) => this.beats.filter((b) => b.start <= at).length + this.beats.filter((b) => b.end <= at).length;
    const before = crossed(this.at);
    this.at = Math.min(this.length, Math.max(0, to));
    if (crossed(this.at) !== before) this.scene = this.look();
  }

  private look(): Scene {
    const scene: Scene = { count: 0, name: "Start", running: false, outcome: NO_RUN, runs: [], hints: [] };
    let failing: string | null = null;
    let runs = 0;
    for (const beat of this.beats) {
      if (beat.start > this.at) break;
      const { step } = beat;
      scene.count++;
      if (step.type === "code") scene.name = "Writing code";
      else if (step.type === "hint") {
        scene.name = step.auto ? "Free nudge" : `${HINT_LEVEL_NAMES[step.level]} hint`;
        scene.hints.push({ part: 0, level: step.level, text: step.text, source: step.source, auto: step.auto });
      } else {
        scene.name = `Run ${++runs}`;
        const outcome = beat.end <= this.at ? this.outcomes.get(beat) : undefined;
        scene.running = !outcome;
        scene.outcome = outcome ?? NO_RUN;
        if (!outcome) continue;
        const total = this.problem.parts[0].tests.length;
        scene.runs = addRun(scene.runs, markRun(outcome, failing, { part: 0, total, after: scene.hints.length }));
        failing = firstFailure(outcome);
      }
    }
    return scene;
  }
}
