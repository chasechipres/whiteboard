import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { askClaudeCode } from "@/lib/claudeCode.ts";
import { answerHint, fromThisApp, parseHintRequest } from "@/lib/hintHandler.ts";
import { coachStatus } from "@/lib/hintSource.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = parseHintRequest(await request.json().catch(() => null));
  if (!parsed) return Response.json({ error: "Bad hint request" }, { status: 400 });

  const live = (await coachStatus()).source === "claude-code";
  if (live && !fromThisApp(request.headers)) return Response.json({ error: "Hints are only for this app's own page" }, { status: 403 });

  return Response.json(
    await answerHint(parsed.problem, parsed.req, {
      live: async () => live,
      ask: (prompt) => askClaudeCode(prompt, request.signal),
      readReference: (id) => readFile(join(process.cwd(), "solutions", `${id}.py`), "utf8").catch(() => null),
    }),
  );
}
