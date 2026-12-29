// Clicks through the built page: node claude-page/check/run.mjs, after node claude-page/build.mjs.
// It runs in Node with React and Pyodide from node_modules, a small stand-in for the browser (dom.mjs) and a made-up
// answer from Claude. So it can't see the layout, the CodeMirror editor, Preact or a real hint: see the README.
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadPyodide } from "pyodide";
import { El, Ev, Node, all, document as d, window as w } from "./dom.mjs";

const out = join(import.meta.dirname, "..", "out");
const built = (path) => pathToFileURL(join(out, path)).href;
const solution = join(import.meta.dirname, "..", "..", "solutions", "merge-windows.py");
if (!existsSync(join(out, "index.html"))) {
  console.error("Nothing built yet. Run node claude-page/build.mjs first.");
  process.exit(1);
}

const messages = new Set();
for (const kind of ["error", "warn"]) console[kind] = (...a) => messages.add(a.map(String).join(" ").slice(0, 300));
process.on("unhandledRejection", (e) => messages.add(`rejection ${e?.stack ?? e}`));
process.on("uncaughtException", (e) => messages.add(`uncaught ${e?.stack ?? e}`));

/** Runs the page's own Python worker here instead of in a Worker. */
class PythonWorker {
  listeners = [];
  waiting = [];
  constructor() {
    const send = (data) => setTimeout(() => this.listeners.forEach((f) => f({ data })));
    this.self = { location: { pathname: "/" }, postMessage: send };
    void import(built("app/claude/python-worker-source.js")).then(({ default: source }) => {
      const noFetch = () => { throw new Error("the page fetches nothing"); };
      new Function("self", "importScripts", "loadPyodide", "fetch", source)(this.self, () => {}, () => loadPyodide(), noFetch);
      this.ready = true;
      for (const data of this.waiting) this.self.onmessage({ data });
    });
  }
  addEventListener(type, f) { if (type === "message") this.listeners.push(f); }
  removeEventListener(type, f) { this.listeners = this.listeners.filter((x) => x !== f); }
  postMessage(data) { this.ready ? this.self.onmessage({ data }) : this.waiting.push(data); }
  terminate() {}
}

const globals = {
  window: w, document: d, location: w.location, localStorage: w.localStorage, Worker: PythonWorker,
  ResizeObserver: class { observe() {} disconnect() {} unobserve() {} },
  CustomEvent: Ev, Event: Ev, HTMLElement: El, Element: El, Node,
  requestAnimationFrame: w.requestAnimationFrame, cancelAnimationFrame: clearTimeout, getComputedStyle: w.getComputedStyle,
};
for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
URL.createObjectURL = () => "blob:x";

d.documentElement.dataset.theme = /data-theme="(\w+)"/.exec(readFileSync(join(out, "index.html"), "utf8"))[1];
const barColor = d.head.appendChild(new El("meta"));
barColor.setAttribute("name", "theme-color");
Object.defineProperty(barColor, "content", { get() { return this.getAttribute("content"); }, set(v) { this.setAttribute("content", v); } });
d.body.appendChild(new El("div")).id = "app";

const HINT = "Which windows could touch the one you just added?";
const prompts = [];
w.claude = { use: async (name) => (name === "sample" ? async (prompt) => { prompts.push(prompt); return { text: HINT }; } : null) };
// React looks for the page as it loads, so it comes after the globals.
const require = createRequire(import.meta.url);
const { createRoot } = require("react-dom/client");
w.preactCompat = { ...require("react"), render: (view, el) => createRoot(el, { onUncaughtError: (e) => messages.add(`render ${e.stack}`) }).render(view) };

const $ = (s) => d.querySelector(s);
const $$ = (s) => d.querySelectorAll(s);
const page = () => d.body.textContent;
const tick = (ms = 80) => new Promise((done) => setTimeout(done, ms));
const nameOf = (el) => el.getAttribute("aria-label") ?? el.textContent;
const button = (name) => $$("button, a").find((b) => nameOf(b).includes(name));
const click = async (el, ms) => {
  if (!el) throw new Error("nothing to click");
  el.click();
  await tick(ms);
};
const press = (name, ms) => {
  if (!button(name)) throw new Error(`no button named ${name}`);
  return click(button(name), ms);
};
const until = async (test, what) => {
  const start = Date.now();
  while (!test()) {
    if (Date.now() - start > 30_000) throw new Error(`never happened: ${what}\n${$("#app").textContent.slice(0, 1500)}`);
    await tick(50);
  }
};
const type = async (el, value) => {
  Object.getOwnPropertyDescriptor(El.prototype, "value").set.call(el, value);
  el.dispatchEvent(new Ev("input"));
  await tick(300);
};
const ok = (passed, what) => {
  console.log(passed ? "ok  " : "FAIL", what);
  if (!passed) process.exitCode = 1;
};

try {
  const { PROBLEMS } = await import(built("app/lib/problems/index.js"));
  await import(built("app/claude/main.js"));
  await tick(400);
  const rows = () => $$(".problem").length;
  ok(rows() === PROBLEMS.length, `home lists ${rows()} problems`);

  const theme = () => d.documentElement.dataset.theme;
  ok(theme() === "dark", "dark by default");
  await press("Light mode");
  ok(theme() === "light" && w.localStorage.getItem("whiteboard-theme") === "light", `light switch, bar color ${barColor.content}`);
  await press("Light mode");
  ok(theme() === "dark", "and back");

  await type($("input"), "stripe");
  const found = rows();
  ok(found > 0 && found < PROBLEMS.length, `search for stripe finds ${found}`);
  await click($(".problem a"), 300);
  ok($("h1") && /reported at [^.]*Stripe/.test(page()), `opens ${$("h1")?.textContent} and names the company`);
  await press("All problems", 300);
  ok(rows() === found, "back to the same filtered list");
  await type($("input"), "");
  ok(rows() === PROBLEMS.length, "search cleared");

  await click($$(".problem").find((row) => row.textContent.includes("Merge Maintenance"))?.querySelector("a"), 300);
  const code = $(".code-box textarea");
  ok(/def /.test(code?.value), "the editor holds the starter code");
  const run = () => $("#run-btn");
  await until(() => run() && !run().disabled, "Python is ready");
  await click(run());
  await until(() => $(".result.fail") && !run().disabled, "a failed test");
  ok(/Input.*Error/.test($(".result.fail").textContent), `a failed test says ${$(".result.fail").textContent}`);
  await until(() => /Claude reads your code/.test(page()), "the coach says hints are live");
  await press("Nudge");
  await until(() => page().includes(HINT), "a live hint");
  ok(prompts.length === 1, "a live hint shows, and Claude is asked once");
  await press("Your input");
  await press("Run input", 1500);
  ok($$(".own-input dd").length === 1, "your input runs");

  await type(code, readFileSync(solution, "utf8"));
  await press("Interview mode");
  await press("End interview");
  ok(/Press End interview again/.test(page()), "End interview asks for a second press");
  await press("End interview", 300);
  ok($(".summary"), "the summary shows");
  await press("Tests");
  await click(run());
  await until(() => $$(".result.pass").length && !run().disabled, "the solution runs");
  ok($(".score.ok") && !$(".result.fail"), "the solution passes");
  await press("Interview mode");
  await press("End interview");
  await press("End interview", 300);
  ok(/1 of 1 part passed before you started/.test(page()), "a problem solved before counts as passed");

  const editorColors = () => all(d.head, (e) => e.localName === "style").map((e) => e.textContent).join();
  const dark = editorColors();
  await press("Light mode", 150);
  ok(dark.includes("background:#") && editorColors() !== dark, "the editor recolors with the switch");

  await press("All problems", 300);
  await press("Watch a replay", 2500);
  const typed = $(".code-box textarea").value;
  await tick(3000);
  ok($(".code-box textarea").value !== typed, "a replay types on its own");
  await press("Pause");
  const place = () => $(".replay-at").textContent;
  const step = async (n) => { for (let i = 0; i < Math.abs(n); i++) await press(n > 0 ? "Next step" : "Previous step"); };
  await step(-20);
  ok(/^0 of/.test(place()), "steps back to the start");
  await step(20);
  await until(() => $(".score.ok"), "the replay's last run passes");
  const end = $(".code-box textarea").value;
  ok($$(".step.run").length && $$(".bubble").length, `steps to the end: ${place()}`);
  await step(-3);
  ok($(".code-box textarea").value !== end, `the code goes back: ${place()}`);
  await press("Play");
  await press("Exit replay");
  ok(!$(".replay-bar") && $$(".code-box textarea").length === 1, "leaving a replay brings back your own editor");

  w.location.hash = "practice-nope";
  w.dispatchEvent(new Ev("hashchange"));
  await tick(200);
  ok(rows() === PROBLEMS.length, "an unknown address goes home");
} catch (e) {
  ok(false, e.stack);
}
if (messages.size) ok(false, `errors or warnings:\n${[...messages].slice(0, 8).join("\n")}`);
process.exit();
