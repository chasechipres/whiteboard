// Checks every problem: the reference solution passes all tests, and the
// starter code finishes no part (a single test may pass, like one that expects None). Runs Python with the same harness as the browser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadPyodide } from "pyodide";
import { PROBLEMS, getProblem } from "../lib/problems/index.ts";
import { REPLAYS } from "../lib/replays/index.ts";

const root = process.cwd();
const py = await loadPyodide();
py.runPython(readFileSync(join(root, "public/runner/harness.py"), "utf8"));
const runAll = py.globals.get("run_all");

function run(code, tests) {
  const events = [];
  runAll(code, JSON.stringify(tests), (m) => events.push(JSON.parse(m)));
  return events;
}

let failed = 0;
for (const p of PROBLEMS) {
  const tests = p.parts.flatMap((part, i) => part.tests.map((t) => ({ ...t, part: i })));
  const solution = readFileSync(join(root, "solutions", `${p.id}.py`), "utf8");
  const t0 = Date.now();
  const ev = run(solution, tests);
  const bad = ev.filter((e) => e.type === "compile" || (e.type === "test" && !e.passed));
  const passed = ev.filter((e) => e.type === "test" && e.passed).length;
  const starterRun = run(p.starter, tests).filter((e) => e.type === "test" && e.passed);
  const starter = starterRun.length;
  const free = p.parts.flatMap((part, i) => (starterRun.filter((e) => e.part === i).length === part.tests.length ? [i + 1] : []));
  console.log(`${p.id}: solution ${passed}/${tests.length} in ${Date.now() - t0} ms, starter passes ${starter}`);
  for (const b of bad) console.log("  FAIL", b.name ?? "", b.error);
  for (const n of free) console.log(`  FAIL part ${n} passes with the starter code`);
  if (bad.length || passed !== tests.length || free.length) failed++;
}
// Each replay must end with every test passing, and every earlier run must fail, or the story doesn't hold.
for (const r of REPLAYS) {
  const p = getProblem(r.problemId);
  if (!p || p.parts.length !== 1) {
    console.log(`replay ${r.problemId}: needs a one-part problem`);
    failed++;
    continue;
  }
  const tests = p.parts[0].tests.map((t) => ({ ...t, part: 0 }));
  let code = p.starter;
  const runs = [];
  for (const step of r.steps) {
    if (step.type === "code") code = step.code;
    if (step.type === "run") runs.push(run(code, tests).filter((e) => e.type === "test" && e.passed).length === tests.length);
  }
  const ok = runs.length > 0 && runs.at(-1) && runs.slice(0, -1).every((passed) => !passed);
  console.log(`replay ${r.problemId}: ${runs.length} runs, ${ok ? "fails until the last" : "DOESN'T END ON A PASS"}`);
  if (!ok) failed++;
}

if (failed) {
  console.error(`${failed} problem(s) need fixing`);
  process.exit(1);
}
console.log("All problems check out.");
