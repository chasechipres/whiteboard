// The site's two /api routes, answered in the page: Claude writes the hint on the account of whoever has the page open.
import { COACH_SYSTEM_PROMPT, buildHintPrompt, guardHint } from "../lib/coach.js";
import { getProblem } from "../lib/problems/index.js";

let sample = null, allowed = false;
const found = (window.claude?.use?.("sample") ?? Promise.resolve(null)).then((s) => (sample = s ?? null), () => null);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const reply = (body) => ({ ok: true, status: 200, json: async () => body });

async function status() {
  await Promise.race([found, wait(10_000)]);
  return sample
    ? { source: "claude-code", detail: "Claude reads your code and writes each hint" }
    : { source: "written", detail: "Using hints written ahead" };
}

async function hint(req, left) {
  const problem = getProblem(req.problemId);
  const written = (note) => ({ hint: problem.parts[req.part].hints[req.level - 1], level: req.level, source: "written", note });
  // An unasked nudge never brings up Claude's permission question: it uses Claude only after a hint you asked for did.
  if (!sample || (req.trigger !== "button" && !allowed)) return written();
  const code = req.code.slice(0, 20_000);
  const prompt = [COACH_SYSTEM_PROMPT, "",
    buildHintPrompt(problem, { ...req, code, results: req.results.slice(0, 50) }, null), "Reply with the hint text only."].join("\n");
  const limit = AbortSignal.timeout(60_000);
  try {
    const answer = await sample(prompt, { modelTier: "default", cache: false, signal: left && AbortSignal.any ? AbortSignal.any([left, limit]) : limit });
    allowed = true;
    const safe = guardHint(answer.text, { problem, part: req.part, level: req.level, code, reference: null });
    return safe ? { hint: safe, level: req.level, source: "claude-code" } : written("The live hint gave away too much, so this is a written hint.");
  } catch (e) {
    if (left?.aborted) throw e; // the problem was closed, so nobody is waiting for this hint
    if (e?.code === "not_granted") { sample = null; return written("Claude isn't allowed on this page, so this is a written hint."); }
    if (e?.code === "rate_limited") return written("Claude is busy, so this is a written hint. Try again in a minute.");
    return written("Claude didn't answer, so this is a written hint.");
  }
}

export async function liveFetch(url, init) {
  return reply(url === "/api/coach" ? await status() : await hint(JSON.parse(init.body), init.signal));
}

/** The site reads ?replay from the address; here the view's name says it. */
export const view = { name: "home" };
export const pageSearch = () => (view.name.startsWith("watch-") ? "?replay=1" : "");

/** The site keeps the home page's filters in the address. The frame can't, so they last as long as the page is open. */
let filters = "";
export const homeSearch = () => filters;
export const keepFilters = (search) => { filters = search; };

/** Stands in for window.confirm, which the frame blocks: true on a second press of the same button within 5 seconds. */
let armed = null;
export function pressTwice(ask, clear) {
  const what = String(ask);
  if (armed?.what === what) { armed = null; clear(); return true; }
  const mine = (armed = { what });
  ask();
  setTimeout(() => { if (armed === mine) { armed = null; clear(); } }, 5000);
  return false;
}
