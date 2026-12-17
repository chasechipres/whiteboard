import { HINT_LEVEL_NAMES, type HintLevel, type HintRequest, type Problem } from "./types.ts";

export const COACH_SYSTEM_PROMPT = `You are a calm, encouraging coding interview coach watching a candidate practice.
You give exactly one hint at the level you are asked for, and nothing more:
- Nudge: one question that points at the gap. No names of algorithms.
- Concept: name the idea, pattern or data structure that unlocks the next step, in one or two sentences.
- Plan: describe only the next step in plain words or short pseudocode-like prose. Not the whole solution.
- Fix: point at the exact line or condition in their code that is wrong and say why. Do not write the corrected code.
Rules:
- Teach, never solve. Never write the solution or more than one short line of code.
- Base the hint on their actual code and failing tests. If their approach is reasonable, build on it rather than steering them to another one.
- The reference solution is only for your judgment. Never quote it or reveal its structure beyond the requested level.
- At most 3 sentences, plain text, no headings, no markdown code blocks.
- If they are already on the right track, say so briefly and point at what is left.`;

function numbered(code: string) {
  return code
    .split("\n")
    .map((line, i) => `${String(i + 1).padStart(3, " ")} | ${line}`)
    .join("\n");
}

export function buildHintPrompt(problem: Problem, req: HintRequest, reference: string | null) {
  const part = problem.parts[req.part];
  const failing = req.results.filter((r) => !r.passed);
  const passing = req.results.filter((r) => r.passed).length;
  const level = HINT_LEVEL_NAMES[req.level];
  const why =
    req.trigger === "button"
      ? "The candidate asked for a hint."
      : req.trigger === "repeat-fail"
        ? "The same test failed twice in a row; offer a gentle unprompted nudge."
        : "The candidate has been idle for a while with failing tests; offer a gentle unprompted nudge.";

  return [
    `Problem: ${problem.title}`,
    problem.intro,
    `Current part (${req.part + 1} of ${problem.parts.length}): ${part.title}`,
    part.prompt,
    "",
    `Test results: ${passing} passing, ${failing.length} failing${req.results.length ? "" : " (not run yet)"}.`,
    ...failing.slice(0, 5).map((r) => `- ${r.name}: ${r.error ?? "failed"}`),
    "",
    "Candidate's code:",
    numbered(req.code),
    "",
    "Written-ahead hint ladder for this part (match its tone and depth; adapt it to their code):",
    ...part.hints.map((h, i) => `${HINT_LEVEL_NAMES[(i + 1) as HintLevel]}: ${h}`),
    "",
    reference ? `Reference solution (for your judgment only, never reveal it):\n${reference}` : "",
    "",
    `${why} Give one ${level} hint now.`,
  ].join("\n");
}

/** Drops anything that looks like a code dump, so a hint can never hand over the solution. */
export function guardHint(text: string): string | null {
  let t = text.trim();
  if (!t) return null;
  const fence = /```[\s\S]*?```/g;
  const blocks = t.match(fence) ?? [];
  for (const b of blocks) {
    const lines = b.replace(/```\w*/g, "").split("\n").filter((l) => l.trim());
    if (lines.length > 1) return null;
  }
  t = t.replace(fence, (b) => b.replace(/^```\w*\n?/, "`").replace(/\n?```$/, "`"));
  const codeLike = t.split("\n").filter((l) => /^\s{2,}\S/.test(l) || /^\s*(def|class|for|while|if|return)\b.*:?\s*$/.test(l));
  if (codeLike.length > 1) return null;
  return t.length > 700 ? t.slice(0, 700).replace(/\s+\S*$/, "") + "…" : t;
}
