import { SCRIPTED } from "./scripted.ts";
import type { Replay } from "./types.ts";

/**
 * Replays saved from real sessions with live hints (see "Recording a replay" in the README). Save the file
 * in lib/replays/recorded/ and import it here; a recording takes the place of that problem's scripted one.
 */
const RECORDED: Replay[] = [];

export const REPLAYS: Replay[] = [
  ...RECORDED,
  ...SCRIPTED.filter((s) => !RECORDED.some((r) => r.problemId === s.problemId)),
];

export function getReplay(problemId: string): Replay | undefined {
  return REPLAYS.find((r) => r.problemId === problemId);
}
