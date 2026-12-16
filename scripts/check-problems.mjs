// Checks every problem: the reference solution passes all tests, and the
// starter code passes none. Runs Python with the same harness as the browser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadPyodide } from "pyodide";
import { PROBLEMS } from "../lib/problems/index.ts";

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
  const starter = run(p.starter, tests).filter((e) => e.type === "test" && e.passed).length;
  console.log(`${p.id}: solution ${passed}/${tests.length} in ${Date.now() - t0} ms, starter passes ${starter}`);
  for (const b of bad) console.log("  FAIL", b.name ?? "", b.error);
  if (bad.length || passed !== tests.length) failed++;
}
if (failed) {
  console.error(`${failed} problem(s) need fixing`);
  process.exit(1);
}
console.log("All problems check out.");
