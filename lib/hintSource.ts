import { claudeCodeAvailable } from "./claudeCode.ts";

export type CoachStatus = { source: "claude-code" | "written"; detail: string };

export async function coachStatus(): Promise<CoachStatus> {
  const wanted = process.env.VERCEL ? "written" : (process.env.HINT_SOURCE ?? "claude-code");
  if (wanted !== "claude-code") return { source: "written", detail: "Using hints written ahead" };
  const cli = await claudeCodeAvailable();
  return cli.ok
    ? { source: "claude-code", detail: `Claude Code ${cli.detail} on this computer, using your Claude plan` }
    : { source: "written", detail: "Claude Code isn't installed here, so hints are the written ones" };
}
