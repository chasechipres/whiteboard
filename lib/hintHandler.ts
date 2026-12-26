// What /api/hint does, kept apart from the route so it can be tested without a server or Claude Code.
import { buildHintPrompt, guardHint } from "./coach.ts";
import { getProblem } from "./problems/index.ts";
import type { HintLevel, HintRequest, HintResponse, Problem, TestResult } from "./types.ts";

const TRIGGERS = ["button", "repeat-fail", "idle"];
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);

/** Checks a request body and cuts long text. Null means it isn't a hint request. */
export function parseHintRequest(body: unknown): { problem: Problem; req: HintRequest } | null {
  if (!isRecord(body)) return null;
  const { problemId, part, level, code, results, trigger, compileError, timedOut, earlierHints } = body;
  const problem = typeof problemId === "string" ? getProblem(problemId) : undefined;
  if (!problem || typeof part !== "number" || !Number.isInteger(part) || !problem.parts[part]) return null;
  if (typeof level !== "number" || ![1, 2, 3, 4].includes(level)) return null;
  if (typeof code !== "string" || typeof trigger !== "string" || !TRIGGERS.includes(trigger)) return null;

  const clean: TestResult[] = [];
  for (const r of Array.isArray(results) ? results.slice(0, 50) : []) {
    if (!isRecord(r) || typeof r.name !== "string" || typeof r.part !== "number" || typeof r.passed !== "boolean") return null;
    clean.push({ name: r.name.slice(0, 200), part: r.part, passed: r.passed, error: text(r.error, 1000) });
  }
  return {
    problem,
    req: {
      problemId: problem.id,
      part,
      level: level as HintLevel,
      code: code.slice(0, 20_000),
      results: clean,
      compileError: text(compileError, 1000) || undefined,
      timedOut: timedOut === true,
      earlierHints: (Array.isArray(earlierHints) ? earlierHints : []).filter((h) => typeof h === "string").slice(-6).map((h) => h.slice(0, 700)),
      trigger: trigger as HintRequest["trigger"],
    },
  };
}

export type HintDeps = {
  live: () => Promise<boolean>;
  ask: (prompt: string) => Promise<{ ok: true; text: string } | { ok: false; error: string }>;
  readReference: (problemId: string) => Promise<string | null>;
};

/** One hint: live when Claude Code is there and its reply passes the guard, written otherwise. */
export async function answerHint(problem: Problem, req: HintRequest, deps: HintDeps): Promise<HintResponse> {
  const written = (note?: string): HintResponse => ({ hint: problem.parts[req.part].hints[req.level - 1], level: req.level, source: "written", note });
  if (!(await deps.live())) return written();

  const reference = await deps.readReference(problem.id);
  const answer = await deps.ask(buildHintPrompt(problem, req, reference));
  if (!answer.ok) return written(`${answer.error}, so this is a written hint.`);

  const safe = guardHint(answer.text, { problem, part: req.part, level: req.level, code: req.code, reference });
  if (!safe) return written("The live hint gave away too much, so this is a written hint.");
  return { hint: safe, level: req.level, source: "claude-code" };
}

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/**
 * True when a request comes from this app's own page on this computer. Any site open in the browser can post to
 * 127.0.0.1, so a live hint, which spends the user's Claude plan, checks where the request came from.
 */
export function fromThisApp(headers: Headers): boolean {
  const host = headers.get("host") ?? "";
  if (!LOCAL.test(host)) return false;
  const origin = headers.get("origin");
  if (origin === null) return headers.get("sec-fetch-site") !== "cross-site";
  return URL.canParse(origin) && new URL(origin).host === host;
}
