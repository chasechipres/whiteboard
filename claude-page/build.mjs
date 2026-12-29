// Makes the live coach page in claude-page/out from the app's own files: node claude-page/build.mjs. See README.md here.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const here = import.meta.dirname;
const repo = path.join(here, "..");
const out = path.join(here, "out");
fs.rmSync(out, { recursive: true, force: true });
const read = (p) => fs.readFileSync(path.join(repo, p), "utf8");
const write = (p, s) => {
  const f = path.join(out, p);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, s);
};
function swap(src, from, to, count, where) {
  const n = src.split(from).length - 1;
  if (n !== count) throw new Error(`${where}: expected ${count} of ${JSON.stringify(from)}, found ${n}`);
  return src.split(from).join(to);
}

// Lines the page answers itself, because it has no server and runs in a sandboxed frame.
const SWAPS = {
  "components/Pad.tsx": [
    ['fetch("/api/coach")', 'liveFetch("/api/coach")', 1],
    ['fetch("/api/hint", {', 'liveFetch("/api/hint", {', 1],
    ["window.location.search", "pageSearch()", 1],
    ['window.confirm("Replace your code with the starter code?")', "pressTwice(() => setToast(\"Press Reset again to go back to the starter code.\"), () => setToast(null))", 1],
    ['window.confirm("End the interview now and see how you did?")', "pressTwice(() => setToast(\"Press End interview again to stop.\"), () => setToast(null))", 1],
  ],
  "components/Home.tsx": [
    ["window.location.search", "homeSearch()", 1],
    ['window.history.replaceState(window.history.state, "", window.location.pathname + writeFilters(next));', "keepFilters(writeFilters(next));", 1],
  ],
  "lib/progress.ts": [["window.localStorage", "storage", 4]],
  "lib/runner.ts": [['new Worker(withBase("/runner/py-worker.js"))', "newPythonWorker()", 1]],
};
const NEEDS = {
  "components/Pad.tsx": "liveFetch, pageSearch, pressTwice",
  "components/Home.tsx": "homeSearch, keepFilters",
  "lib/progress.ts": "storage",
  "lib/runner.ts": "newPythonWorker",
};
const files = [
  ...fs.readdirSync(path.join(repo, "components")).map((f) => "components/" + f),
  ...["catalog", "coach", "highlight", "interview", "ownInput", "panes", "progress", "runner", "storage", "theme", "types"].map((f) => `lib/${f}.ts`),
  ...fs.readdirSync(path.join(repo, "lib/problems")).map((f) => "lib/problems/" + f),
  ...fs.readdirSync(path.join(repo, "lib/replays")).filter((f) => f.endsWith(".ts")).map((f) => "lib/replays/" + f),
];
for (const f of files) {
  let src = read(f);
  for (const [a, b, n] of SWAPS[f] ?? []) src = swap(src, a, b, n, f);
  if (NEEDS[f]) src = src.replace(/^("use client";\n)?/, (m) => `${m}import { ${NEEDS[f]} } from "@/claude/${f === "lib/progress.ts" || f === "lib/runner.ts" ? "env" : "live"}.js";\n`);
  let js = ts.transpileModule(src, { fileName: f, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.React, isolatedModules: true, removeComments: false } }).outputText;
  const up = "../".repeat(f.split("/").length - 1);
  js = js.replace(/^((?:import|export)\b[^;"'`]*?from\s+|import\s+)"([^"]+)"/gm, (m, kw, spec) => {
    const own = { react: "claude/react.js", "next/link": "claude/link.js", "@monaco-editor/react": "claude/editor.js", "@/lib/site.ts": "claude/env.js" }[spec];
    if (own) return `${kw}"${up}${own}"`;
    if (spec === "./site.ts") return `${kw}"${up}claude/env.js"`;
    if (spec.startsWith("@/")) return `${kw}"${up}${spec.slice(2).replace(/\.tsx?$/, ".js")}"`;
    if (spec.startsWith(".")) return `${kw}"${spec.replace(/\.tsx?$/, ".js")}"`;
    throw new Error(`${f}: unexpected import ${spec}`);
  });
  if (f.endsWith(".tsx") && !/import React\b/.test(js)) js = `import React from "${up}claude/react.js";\n` + js;
  write("app/" + f.replace(/\.tsx?$/, ".js"), js);
}

// Python worker: the repo's own worker and harness, with Pyodide from the CDN at the repo's version.
const pyVer = JSON.parse(read("package-lock.json")).packages["node_modules/pyodide"].version;
const cdn = `https://cdn.jsdelivr.net/pyodide/v${pyVer}/full/`;
let w = read("public/runner/py-worker.js");
w = w.replace(/^\/\/ The site can be served[^\n]*\nconst base = [^\n]*\n/m, "");
w = swap(w, "`${base}/pyodide/pyodide.js`", JSON.stringify(cdn + "pyodide.js"), 1, "py-worker");
w = swap(w, "`${base}/pyodide/`", JSON.stringify(cdn), 1, "py-worker");
w = swap(w, "await (await fetch(`${base}/runner/harness.py`)).text()", JSON.stringify(read("public/runner/harness.py")), 1, "py-worker");
if (w.includes("${base}")) throw new Error("py-worker: a base path is left");
write("app/claude/python-worker-source.js", `// Made by build.mjs from public/runner/.\nexport default ${JSON.stringify(w)};\n`);

for (const f of fs.readdirSync(path.join(here, "claude"))) {
  write(f === "index.html" ? f : "app/claude/" + f, read("claude-page/claude/" + f));
}
write("app/globals.css", read("app/globals.css"));
console.log("built claude-page/out from", execSync("git rev-parse HEAD", { cwd: repo }).toString().trim());
