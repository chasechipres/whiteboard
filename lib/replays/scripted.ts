// Scripted walkthroughs for the demo. Each one plays a plausible first attempt, runs the real tests in the
// browser, and shows the coach's hints from the problem's own written ladder, so they stay in step with it.
import { getProblem } from "../problems/index.ts";
import type { HintLevel } from "../types.ts";
import type { Replay, ReplayStep } from "./types.ts";

function script(problemId: string, blurb: string, build: (api: Api) => ReplayStep[]): Replay {
  const problem = getProblem(problemId);
  if (!problem) throw new Error(`No problem ${problemId}`);
  const api: Api = {
    code: (wait, body) => ({ wait, type: "code", code: problem.starter.replace("    pass\n", body) }),
    run: (wait) => ({ wait, type: "run" }),
    hint: (wait, level, auto = false) => ({ wait, type: "hint", level, text: problem.parts[0].hints[level - 1], source: "written", auto }),
  };
  return { problemId, kind: "scripted", blurb, steps: build(api) };
}

type Api = {
  /** Replaces the starter's `pass` with this function body. */
  code: (wait: number, body: string) => ReplayStep;
  run: (wait: number) => ReplayStep;
  hint: (wait: number, level: HintLevel, auto?: boolean) => ReplayStep;
};

export const SCRIPTED: Replay[] = [
  script("merge-windows", "Forgets to sort, then climbs the hint ladder one step at a time.", ({ code, run, hint }) => {
    const attempt = (loop: string, extend: string) => `    merged = []
    for start, end in ${loop}:
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], ${extend})
        else:
            merged.append((start, end))
    return merged
`;
    return [
      code(700, attempt("windows", "end")),
      run(600),
      hint(1600, 1),
      code(2600, attempt("sorted(windows)", "end")),
      run(600),
      hint(1600, 2),
      hint(2400, 3),
      code(2600, attempt("sorted(windows)", "max(merged[-1][1], end)")),
      run(600),
    ];
  }),

  script("calm-stretch", "Runs the same failing test twice, so the coach steps in on its own.", ({ code, run, hint }) => {
    const reset = (fresh: string) => `    best = 0
    seen = set()
    for c in codes:
        if c in seen:
            seen = ${fresh}
        else:
            seen.add(c)
        best = max(best, len(seen))
    return best
`;
    const window = (check: string) => `    last = {}
    left = best = 0
    for right, c in enumerate(codes):
        if ${check}:
            left = last[c] + 1
        last[c] = right
        best = max(best, right - left + 1)
    return best
`;
    return [
      code(700, reset("{c}")),
      run(600),
      code(1800, reset("set([c])")),
      run(500),
      hint(1200, 1, true),
      hint(2600, 2),
      code(2400, window("c in last")),
      run(600),
      hint(1600, 3),
      code(2600, window("c in last and last[c] >= left")),
      run(600),
    ];
  }),

  script("matching-orders", "Nearly right on the first try: the hint points at the one detail left.", ({ code, run, hint }) => {
    const attempt = (store: string) => `    first = {}
    for j, x in enumerate(amounts):
        if budget - x in first:
            return [first[budget - x], j]
${store}
    return []
`;
    return [
      code(700, attempt("        first[x] = j")),
      run(600),
      hint(1600, 1),
      hint(2600, 2),
      code(2600, attempt("        if x not in first:\n            first[x] = j")),
      run(600),
    ];
  }),
];
