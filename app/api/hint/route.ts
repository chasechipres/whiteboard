import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { askClaudeCode } from "@/lib/claudeCode.ts";
import { buildHintPrompt, guardHint } from "@/lib/coach.ts";
import { coachStatus } from "@/lib/hintSource.ts";
import { getProblem } from "@/lib/problems/index.ts";
import type { HintRequest, HintResponse } from "@/lib/types.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function written(req: HintRequest, note?: string): HintResponse {
  const problem = getProblem(req.problemId)!;
  return { hint: problem.parts[req.part].hints[req.level - 1], level: req.level, source: "written", note };
}

export async function POST(request: Request) {
  const req = (await request.json()) as HintRequest;
  const problem = getProblem(req.problemId);
  if (!problem || !problem.parts[req.part] || ![1, 2, 3, 4].includes(req.level) || typeof req.code !== "string") {
    return Response.json({ error: "Bad hint request" }, { status: 400 });
  }
  req.code = req.code.slice(0, 20_000);
  req.results = Array.isArray(req.results) ? req.results.slice(0, 50) : [];

  const status = await coachStatus();
  if (status.source !== "claude-code") return Response.json(written(req));

  const reference = await readFile(join(process.cwd(), "solutions", `${problem.id}.py`), "utf8").catch(() => null);
  const answer = await askClaudeCode(buildHintPrompt(problem, req, reference));
  if (!answer.ok) return Response.json(written(req, `${answer.error}, so this is a written hint.`));

  const safe = guardHint(answer.text);
  if (!safe) return Response.json(written(req, "The live hint gave away too much, so this is a written hint."));
  return Response.json({ hint: safe, level: req.level, source: "claude-code" } satisfies HintResponse);
}
