import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { COACH_SYSTEM_PROMPT } from "./coach.ts";

const bin = () => process.env.CLAUDE_BIN || "claude";
const TIMEOUT_MS = 60_000;
/** How long a stopped process gets to exit before it's killed outright. */
const KILL_GRACE_MS = 3_000;
/** Hints that may wait behind the one being written, and hints started per minute. A person never gets near either. */
const MAX_WAITING = 2;
const MAX_PER_MINUTE = 12;

/** Environment for the CLI: drop API keys so Claude Code uses the signed-in Claude plan. */
function childEnv() {
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_AUTH_TOKEN;
  return env;
}

export type RunResult = { code: number | null; stdout: string; stderr: string; stopped?: "timeout" | "aborted" };

/** Runs the CLI once. Always settles: a process that ignores SIGTERM is killed after a short grace period. */
export function runCli(
  args: string[],
  input: string,
  { timeoutMs, graceMs = KILL_GRACE_MS, signal }: { timeoutMs: number; graceMs?: number; signal?: AbortSignal },
): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(/*turbopackIgnore: true*/ bin(), args, { cwd: tmpdir(), env: childEnv(), stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let stopped: RunResult["stopped"];
    let killTimer: ReturnType<typeof setTimeout> | undefined;
    const stop = (why: "timeout" | "aborted") => {
      if (stopped) return;
      stopped = why;
      child.kill("SIGTERM");
      killTimer = setTimeout(() => {
        child.kill("SIGKILL");
        // Something the CLI started may still hold these open, which would keep "close" from firing.
        child.stdout.destroy();
        child.stderr.destroy();
      }, graceMs);
    };
    const onAbort = () => stop("aborted");
    const timer = setTimeout(() => stop("timeout"), timeoutMs);
    const settle = (result: RunResult) => {
      clearTimeout(timer);
      clearTimeout(killTimer);
      signal?.removeEventListener("abort", onAbort);
      resolve(result);
    };
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (err) => settle({ code: -1, stdout, stderr: String(err), stopped }));
    child.on("close", (code) => settle({ code, stdout, stderr, stopped }));
    // A CLI that exits before reading its input breaks the pipe. The exit code already says what happened.
    child.stdin.on("error", () => undefined);
    if (signal?.aborted) onAbort();
    else signal?.addEventListener("abort", onAbort);
    child.stdin.end(input);
  });
}

type Availability = { ok: boolean; detail: string };
let available: (Availability & { until: number }) | null = null;

/** Whether Claude Code runs here. Checked again after a while, so installing or removing it is noticed without a restart. */
export async function claudeCodeAvailable(now = Date.now()): Promise<Availability> {
  if (available && now < available.until) return available;
  const r = await runCli(["--version"], "", { timeoutMs: 10_000 });
  available =
    r.code === 0
      ? { ok: true, detail: r.stdout.trim(), until: now + 5 * 60_000 }
      : { ok: false, detail: "Claude Code CLI not found", until: now + 15_000 };
  return available;
}

/** Lets a few jobs wait behind the running one and limits how many start per minute. Null means there's no room. */
export function createQueue({ maxWaiting = MAX_WAITING, maxPerMinute = MAX_PER_MINUTE, now = Date.now } = {}) {
  let tail: Promise<unknown> = Promise.resolve();
  let pending = 0;
  let started: number[] = [];
  return function enqueue<T>(job: () => Promise<T>): Promise<T> | null {
    started = started.filter((t) => now() - t < 60_000);
    if (pending > maxWaiting || started.length >= maxPerMinute) return null;
    started.push(now());
    pending++;
    const result = tail.then(job).finally(() => pending--);
    tail = result.catch(() => undefined);
    return result;
  };
}

const enqueue = createQueue();

export type CliAnswer = { ok: true; text: string } | { ok: false; error: string };

/** Reads what `claude -p --output-format json` printed. */
export function readReply(r: RunResult): CliAnswer {
  if (r.stopped === "timeout") return { ok: false, error: "Claude Code took too long" };
  if (r.stopped === "aborted") return { ok: false, error: "The hint was cancelled" };
  if (r.code !== 0) {
    const msg = (r.stdout + r.stderr).toLowerCase();
    const limit = /limit|usage|quota|rate/.test(msg);
    return { ok: false, error: limit ? "Claude usage limit reached" : `Claude Code exited (${r.code})` };
  }
  try {
    const parsed = JSON.parse(r.stdout);
    if (parsed.is_error || typeof parsed.result !== "string") {
      return { ok: false, error: String(parsed.result ?? "Claude Code returned an error") };
    }
    return { ok: true, text: parsed.result };
  } catch {
    return { ok: false, error: "Couldn't read Claude Code's reply" };
  }
}

/** Asks Claude Code for one hint, with no tools. One at a time; stops early if the page that asked goes away. */
export async function askClaudeCode(prompt: string, signal?: AbortSignal): Promise<CliAnswer> {
  const job = enqueue(async (): Promise<CliAnswer> => {
    if (signal?.aborted) return { ok: false, error: "The hint was cancelled" };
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
    const r = await runCli(args, prompt, { timeoutMs: TIMEOUT_MS, signal });
    if (r.code === -1) available = null; // the CLI is gone, so check again before the next hint
    return readReply(r);
  });
  return job ?? { ok: false, error: "Too many hints were asked for at once" };
}
