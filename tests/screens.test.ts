// The rules behind the screens: panel sizes, the theme, list filters, the home preview's colors and the input tab.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { NO_FILTERS, matches, readFilters, writeFilters } from "../lib/catalog.ts";
import { highlight } from "../lib/highlight.ts";
import { startingInput } from "../lib/ownInput.ts";
import { MIN, defaultPanes, readPanes, resize } from "../lib/panes.ts";
import { PROBLEMS } from "../lib/problems/index.ts";
import { BAR_COLOR, THEME_KEY, THEME_SCRIPT, asTheme } from "../lib/theme.ts";

const css = readFileSync(join(import.meta.dirname, "..", "app", "globals.css"), "utf8");
const tokens = (block: string) => Object.fromEntries(Array.from(block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g), (m) => [m[1], m[2]]));
const dark = tokens(css.slice(css.indexOf(":root {"), css.indexOf(':root[data-theme="light"]')));
const light = tokens(css.slice(css.indexOf(':root[data-theme="light"]'), css.indexOf("* { box-sizing")));

function contrast(a: string, b: string) {
  const [x, y] = [a, b].map((hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  });
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("themes", () => {
  it("are dark unless light was picked", () => {
    assert.equal(asTheme("light"), "light");
    for (const other of [null, undefined, "", "blue", "dark"]) assert.equal(asTheme(other), "dark");
    assert.match(THEME_SCRIPT, new RegExp(THEME_KEY));
  });

  it("color the browser's bars like the page", () => {
    assert.equal(BAR_COLOR.dark, dark.bg);
    assert.equal(BAR_COLOR.light, light.bg);
  });

  for (const [name, t] of Object.entries({ dark, light })) {
    it(`${name}: every text color reads at 4.5:1 or better where it's used`, () => {
      const pairs = [
        ...["ink", "soft", "muted", "act-text", "ok", "bad"].flatMap((ink) => ["bg", "pane"].map((on) => [ink, on])),
        ...["ink", "soft"].map((ink) => [ink, "raise"]),
        ...["code-keyword", "code-string", "code-number", "muted", "ink"].map((ink) => [ink, "editor"]),
        ["talk", "talk-bg"], ["talk", "pane"], ["ink", "talk-bg"], ["act-ink", "act"], ["act-ink", "act-hi"], ["ink", "raise-hi"], ["bg", "ink"],
      ];
      for (const [ink, on] of pairs) {
        const ratio = contrast(t[ink], t[on]);
        assert.ok(ratio >= 4.5, `${ink} on ${on} is ${ratio.toFixed(2)}:1`);
      }
    });
  }
});

describe("panel sizes", () => {
  const { left, bottom } = defaultPanes();

  it("stay between the smallest useful size and a share of the window", () => {
    assert.deepEqual(resize(left, "left", 400, 1440), { size: 400, folded: false });
    assert.equal(resize(left, "left", MIN.left - 40, 1440).size, MIN.left);
    assert.equal(resize(left, "left", 2000, 1000).size, 360);
  });

  it("fold when dragged nearly shut, and remember the size from before", () => {
    assert.deepEqual(resize(left, "left", 60, 1440), { size: left.size, folded: true });
    assert.equal(resize({ ...bottom, folded: true }, "bottom", 200, 900).folded, false);
  });

  it("are read back, and anything broken falls back to the defaults", () => {
    const saved = { ...defaultPanes(), right: { size: 300, folded: true } };
    assert.deepEqual(readPanes(JSON.stringify(saved)), saved);
    for (const bad of [null, "", "nope", "null", "[]", '{"left":{"size":"wide"}}', '{"left":{"size":3}}']) assert.deepEqual(readPanes(bad), defaultPanes(), String(bad));
  });
});

describe("list filters", () => {
  const item = { title: "Fleet Rollout Order", kind: "classic", difficulty: "hard", topics: ["graphs", "topological sort"], reportedAt: ["Uber"] };
  const f = (change: object) => ({ ...NO_FILTERS, ...change });

  it("match every word against the title, topics and company", () => {
    for (const q of ["", "  ", "fleet", "ORDER graph", "uber rollout"]) assert.ok(matches(item, f({ q })), q);
    assert.ok(!matches(item, f({ q: "fleet airbnb" })));
  });

  it("narrow by topic, kind, difficulty and company", () => {
    assert.ok(matches(item, f({ topic: "graphs", kind: "classic", level: "hard", company: "Uber" })));
    for (const wrong of [{ topic: "graph" }, { kind: "multipart" }, { level: "easy" }, { company: "OpenAI" }]) assert.ok(!matches(item, f(wrong)));
    assert.ok(!matches({ ...item, reportedAt: undefined }, f({ company: "Uber" })));
  });

  it("go into the address and back", () => {
    const filters = f({ q: "two words", topic: "topological sort" });
    assert.deepEqual(readFilters(writeFilters(filters)), filters);
    assert.equal(writeFilters(NO_FILTERS), "");
    assert.deepEqual(readFilters("?replay=1"), NO_FILTERS);
  });
});

describe("the home preview's colors", () => {
  it("name keywords, strings, comments and numbers, and lose nothing", () => {
    const code = 'def f(x):\n    """Return it."""\n    return x + 10  # not "this"\n';
    const tokens = highlight(code);
    assert.equal(tokens.map((t) => t.text).join(""), code);
    assert.deepEqual(tokens.filter((t) => t.kind).map((t) => [t.kind, t.text]), [
      ["keyword", "def"], ["string", '"""Return it."""'], ["keyword", "return"], ["number", "10"], ["comment", '# not "this"'],
    ]);
  });
});

describe("the input tab's first lines", () => {
  for (const p of PROBLEMS) {
    it(`are a call that can run: ${p.id}`, () => {
      p.parts.forEach((_, i) => {
        const text = startingInput(p, i);
        assert.ok(text.trim());
        assert.doesNotMatch(text, /\bassert\b/);
        const count = (c: string) => text.split(c).length;
        assert.equal(count("("), count(")"));
      });
    });
  }
});
