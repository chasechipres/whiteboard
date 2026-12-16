import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { COACH_SYSTEM_PROMPT } from "./coach.ts";

const BIN = process.env.CLAUDE_BIN || "claude";
const TIMEOUT_MS = 60_000;

/** Environment for the CLI: drop API keys so Claude Code uses the signed-in Claude plan. */
function childEnv() {
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_AUTH_TOKEN;
  return env;
}

function run(args: string[], input: string, timeoutMs: number): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(/*turbopackIgnore: true*/ BIN, args, { cwd: tmpdir(), env: childEnv(), stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), timeoutMs);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: String(err) });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
    child.stdin.end(input);
  });
}

let available: { ok: boolean; detail: string } | null = null;

export async function claudeCodeAvailable() {
  if (available) return available;
  const r = await run(["--version"], "", 10_000);
  available = r.code === 0 ? { ok: true, detail: r.stdout.trim() } : { ok: false, detail: "Claude Code CLI not found" };
  return available;
}

let queue: Promise<unknown> = Promise.resolve();

/** Asks Claude Code for one hint. Runs one request at a time, with no tools. */
export function askClaudeCode(prompt: string): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const job = queue.then(async () => {
    const args = [
      "-p",
      "--output-format",
      "json",
      "--tools",
      "",
      "--strict-mcp-config",
      "--no-session-persistence",
      "--system-prompt",
      COACH_SYSTEM_PROMPT,
    ];
    if (process.env.CLAUDE_HINT_MODEL) args.push("--model", process.env.CLAUDE_HINT_MODEL);
    const r = await run(args, prompt, TIMEOUT_MS);
    if (r.code !== 0) {
      const msg = (r.stdout + r.stderr).toLowerCase();
      const limit = /limit|usage|quota|rate/.test(msg);
      return { ok: false as const, error: limit ? "Claude usage limit reached" : `Claude Code exited (${r.code})` };
    }
    try {
      const parsed = JSON.parse(r.stdout);
      if (parsed.is_error || typeof parsed.result !== "string") {
        return { ok: false as const, error: String(parsed.result ?? "Claude Code returned an error") };
      }
      return { ok: true as const, text: parsed.result };
    } catch {
      return { ok: false as const, error: "Couldn't read Claude Code's reply" };
    }
  });
  queue = job.catch(() => undefined);
  return job;
}
