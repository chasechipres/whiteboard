// Shared pieces for the three dark looks: real problem content, icons, Dart, and a small Python highlighter.
const P = {
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>', timer: '<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>', left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  chev: '<path d="m9 18 6-6-6-6"/>', down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m6 15 6-6 6 6"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>', tests: '<path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"/>',
  pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', dot: '<circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
};
export const icon = (n, s = 16, w = 1.75) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

export const dart = (s = 30, mood = "calm") => `<svg class="dart" width="${s}" height="${s}" viewBox="0 0 64 64" role="img" aria-label="Dart"><path d="M4 30 L60 6 L40 58 L30 36 Z" fill="var(--dart)"/><path d="M30 36 L60 6 L22 33 Z" fill="var(--dart-hi)"/><path d="M30 36 L33 48 L40 58 Z" fill="var(--dart-tail)"/><circle cx="41" cy="24" r="3.2" fill="#fff"/><circle cx="41.6" cy="24.4" r="1.6" fill="#14152b"/><path d="${mood === "cheer" ? "M44 31 q3 3 6 0" : "M44 31 h5"}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const RE = /("""[\s\S]*?"""|"[^"\n]*")|(#.*)|\b(def|class|return|for|in|if|else|not|and|or|from|import|is|None|self)\b|\b(set|list|str|int|len|max|enumerate|sorted|bisect_right)\b|\b(\d[\d_]*)\b/g;
export function code(src, { active = 0, from = 1, fail = 0 } = {}) {
  return `<div class="code">` + src.replace(/\n$/, "").split("\n").map((l, i) => {
    let out = "", at = 0;
    for (const m of l.matchAll(RE)) {
      out += esc(l.slice(at, m.index));
      const cls = m[1] ? "s" : m[2] ? "c" : m[3] ? "k" : m[4] ? "b" : "n";
      out += `<i class="${cls}">${esc(m[0])}</i>`;
      at = m.index + m[0].length;
    }
    out += esc(l.slice(at));
    const n = i + from;
    return `<div class="ln${n === active ? " on" : ""}${n === fail ? " bad" : ""}"><b>${n}</b><span>${out || " "}${n === active ? '<u class="caret"></u>' : ""}</span></div>`;
  }).join("") + `</div>`;
}

export const CALM = `def longest_calm_stretch(codes: list[str]) -> int:
    """Length of the longest contiguous run with no repeated code."""
    best = 0
    seen = set()
    for c in codes:
        if c in seen:
            seen = set([c])
        else:
            seen.add(c)
        best = max(best, len(seen))
    return best
`;
export const CONFIG = `from bisect import bisect_right


class ConfigStore:
    def __init__(self):
        self.times = {}
        self.values = {}

    def set(self, key, value, at):
        self.times.setdefault(key, []).append(at)
        self.values.setdefault(key, []).append(value)

    def get(self, key, at=None):
        if key not in self.times:
            return None
        if at is None:
            return self.values[key][-1]
        i = bisect_right(self.times[key], at)
        return self.values[key][i - 1] if i else None

    def delete(self, key, at):
        self.set(key, None, at)

    def keys(self, at=None):
        return sorted(self.times)
`;
export const CACHE = `class RecentCache:
    def __init__(self, capacity, clock=None):
        self.capacity = capacity
        self.clock = clock or time.monotonic
        self.items = OrderedDict()

    def get(self, key):
        if key not in self.items:
            return -1
        value, expires = self.items[key]
`;

export const problems = [
  { id: "recent-cache", t: "Recently Used Cache", d: "Medium", topics: ["design", "hashing", "linked lists"], parts: 3, done: 2, multi: 1, now: "Part 3: stats for the dashboard", all: ["Part 1: evict the least recently used", "Part 2: expiring entries", "Part 3: stats for the dashboard"] },
  { id: "config-store", t: "Versioned Config Store", d: "Medium", topics: ["design", "binary search"], parts: 3, done: 0, multi: 1 },
  { id: "work-queue", t: "Fault-Tolerant Work Queue", d: "Hard", topics: ["design", "queues"], parts: 3, done: 0, multi: 1 },
  { id: "matching-orders", t: "Matching Orders", d: "Easy", topics: ["hashing", "arrays"], parts: 1, done: 1, replay: "Nearly right on the first try: the hint points at the one detail left." },
  { id: "calm-stretch", t: "Longest Calm Stretch", d: "Medium", topics: ["sliding window", "hashing"], parts: 1, done: 0, replay: "Runs the same failing test twice, so the coach steps in on its own." },
  { id: "busy-rack-groups", t: "Busy Rack Groups", d: "Medium", topics: ["graphs", "bfs/dfs"], parts: 1, done: 0 },
  { id: "merge-windows", t: "Merge Maintenance Windows", d: "Medium", topics: ["intervals", "sorting"], parts: 1, done: 1, replay: "Forgets to sort, then climbs the hint ladder one step at a time." },
];
export const topics = [["hashing", 3], ["arrays", 1], ["sliding window", 0], ["graphs", 0], ["bfs/dfs", 0], ["intervals", 1, 1], ["sorting", 1, 1], ["design", 2, 1], ["linked lists", 0], ["binary search", 0], ["queues", 0]];
export const week = [["M", 1], ["T", 1], ["W", 1], ["T", 3], ["F", 1], ["S", 2], ["S", 0, 1]];

export const calm = {
  title: "Longest Calm Stretch",
  intro: "An on-call engineer is reading a stream of alert codes. A calm stretch is a run of consecutive alerts where no code repeats. They want the length of the longest calm stretch.",
  part: "Measure the stretch",
  prompt: "Implement <code>longest_calm_stretch(codes)</code>. The last test has 200,000 codes, so checking every run separately will be too slow.",
  tests: [
    ["basic", 0, 'Assertion failed -&gt; assert longest_calm_stretch(["a", "b", "a", "c", "d"]) == 4'],
    ["empty", 1], ["all the same", 1],
    ["repeat far back", 0, 'Assertion failed -&gt; assert longest_calm_stretch(["a", "b", "c", "b", "a", "d", "e"]) == 5'],
    ["200,000 codes", 1],
  ],
  nudge: "When you find a repeat, does the whole stretch have to start over from scratch?",
  concept: "This is a sliding window: keep a left edge and remember the last position where each code appeared.",
};
export const config = {
  title: "Versioned Config Store",
  intro: "Build a config store for a fleet of training jobs. Jobs need to read a setting as it was at any point in time, so nothing is overwritten.",
  parts: ["Part 1: set and read the latest", "Part 2: read as of a time", "Part 3: deletes and listing"],
  p3: "Add <code>delete(key, at)</code>: from time at on, the key reads as None (earlier times still see old values; a later set brings it back). Add <code>keys(at=None)</code>: a sorted list of keys that have a value at that time (latest if at is None).",
  p3tests: [["delete hides later reads", 1], ["set after delete", 1], ["keys at a time", 0, 'Assertion failed -&gt; assert s.keys() == ["a"]']],
};
export const demoNote = "Hints here are the ones written ahead. Run it locally with Claude Code and the coach reads your code to write live hints.";

export const page = (title, font, css, body, phone = false) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${font}&display=block"><style>
*{box-sizing:border-box}html,body{margin:0;height:100%}body{font:15px/22px var(--sans);color:var(--ink);background:var(--bg);-webkit-font-smoothing:antialiased;overflow:hidden}
h1,h2,h3,p,ul,ol{margin:0;padding:0;font-weight:inherit;font-size:inherit}ul,ol{list-style:none}a{color:inherit;text-decoration:none}.i{flex:none;display:block}.dart{flex:none;display:block}
button{font:inherit;color:inherit;background:none;border:0;padding:0}code{font-family:var(--mono);font-size:.9em}code,.err{font-feature-settings:"liga" 0,"calt" 0!important}
.tn{font-variant-numeric:tabular-nums}.row{display:flex;align-items:center}.grow{flex:1;min-width:0}
.code{font:14px/24px var(--mono);font-feature-settings:"liga" 0,"calt" 0;color:var(--code)}.code i{font-style:normal}.code .k{color:var(--k)}.code .b{color:var(--b)}.code .s{color:var(--s)}.code .n{color:var(--n)}.code .c{color:var(--muted)}
.ln{display:grid;grid-template-columns:52px 1fr;white-space:pre;overflow:hidden}.ln b{font-weight:400;color:var(--gut);text-align:right;padding-right:20px}.ln.on{background:var(--cur)}.ln.on b{color:var(--sec)}
.caret{display:inline-block;width:2px;height:17px;background:var(--caret);vertical-align:-3px;margin-left:1px}
${css}</style></head><body class="${phone ? "phone" : ""}">${body}</body></html>`;
