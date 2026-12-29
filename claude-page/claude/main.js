import React, { useEffect, useState } from "./react.js";
import { view } from "./live.js";
import { storage } from "./env.js";
import { Home } from "../components/Home.js";
import { Pad } from "../components/Pad.js";
import { PROBLEMS, getProblem } from "../lib/problems/index.js";
import { REPLAYS } from "../lib/replays/index.js";
import { PROGRESS_KEY, partXp } from "../lib/progress.js";
const h = React.createElement;

/** The page's first version kept its own save. Carry the code, finished parts and hint steps over once. */
function carryOver() {
  try {
    if (storage.getItem(PROGRESS_KEY)) return;
    const old = JSON.parse(storage.getItem("wbcoach:state") ?? "null");
    if (!old?.codes) return;
    const p = { xp: 0, streak: 0, days: {}, problems: {}, topics: {} };
    for (const problem of PROBLEMS) {
      const { id, parts, topics } = problem, at = old.part?.[id] ?? 0;
      if (old.codes[id] == null && !at) continue;
      const here = parts[at].tests, res = old.results?.[id] ?? [];
      const passed = here.every((t) => res.find((r) => r.part === at && r.name === t.name)?.passed);
      const partsDone = passed ? at + 1 : at;
      const hintLevels = parts.map((_, i) => Math.min(4, old.level?.[`${id}:${i}`] ?? 0));
      const xpEarned = hintLevels.slice(0, partsDone).reduce((sum, l) => sum + partXp(l), 0);
      p.problems[id] = { partsDone, hintLevels, xpEarned, code: old.codes[id] };
      p.xp += xpEarned;
      if (partsDone) for (const t of topics) {
        const s = (p.topics[t] ??= { attempts: 0, hints: 0, solved: 0 });
        s.attempts += partsDone; s.solved += partsDone; s.hints += hintLevels.slice(0, partsDone).reduce((a, b) => a + b, 0);
      }
    }
    storage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch { /* start fresh */ }
}

const valid = (name) => (/^(practice|watch)-/.test(name) && getProblem(name.replace(/^\w+-/, "")) ? name : "home");
// The same lists the site's app/page.tsx makes.
const list = PROBLEMS.map(({ id, title, kind, difficulty, topics, reportedAt, intro, starter, parts }) => ({ id, title, kind, difficulty, topics, reportedAt, intro, starter, parts: parts.map((part) => part.title) }));
const replays = REPLAYS.map((r) => ({ id: r.problemId, blurb: r.blurb, kind: r.kind }));

function App() {
  const [name, setName] = useState(view.name);
  useEffect(() => {
    const go = (next) => { view.name = valid(next); setName(view.name); window.scrollTo(0, 0); };
    const link = (e) => { go(e.detail); try { if (location.hash !== "#" + e.detail) location.hash = e.detail; } catch { /* the view still changes */ } };
    const hash = () => { const next = valid(location.hash.slice(1)); if (next !== view.name) go(next); };
    window.addEventListener("wb-go", link);
    window.addEventListener("hashchange", hash);
    return () => { window.removeEventListener("wb-go", link); window.removeEventListener("hashchange", hash); };
  }, []);
  return name === "home" ? h(Home, { problems: list, replays }) : h(Pad, { key: name, problem: getProblem(name.replace(/^\w+-/, "")) });
}

function start(saved) {
  if (saved?.progress && !storage.getItem(PROGRESS_KEY)) storage.setItem(PROGRESS_KEY, saved.progress);
  carryOver();
  view.name = valid(saved?.view ?? location.hash.slice(1));
  const root = document.getElementById("app");
  root.replaceChildren();
  React.render(h(App), root);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ view: view.name, progress: storage.getItem(PROGRESS_KEY) }));
hot?.ready ? hot.ready(start) : start(hot?.data);
