import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { answerHint, fromThisApp, parseHintRequest, type HintDeps } from "../lib/hintHandler.ts";
import { getProblem } from "../lib/problems/index.ts";

const problem = getProblem("merge-windows")!;
const body = {
  problemId: "merge-windows",
  part: 0,
  level: 1,
  code: "def merge_windows(windows):\n    pass",
  results: [{ name: "empty", part: 0, passed: false, error: "TypeError" }],
  trigger: "button",
};

describe("parseHintRequest", () => {
  it("accepts what the pad sends", () => {
    const parsed = parseHintRequest(body);
    assert.equal(parsed?.problem.id, "merge-windows");
    assert.deepEqual(parsed?.req.results, body.results);
    assert.equal(parsed?.req.timedOut, false);
  });

  it("refuses bodies with the wrong shape", () => {
    const wrong: unknown[] = [
      null,
      "text",
      [],
      { ...body, problemId: "nope" },
      { ...body, part: 7 },
      { ...body, part: "0" },
      { ...body, level: 5 },
      { ...body, code: 1 },
      { ...body, trigger: "shout" },
      { ...body, results: [null] },
      { ...body, results: [{ name: {}, part: 0, passed: false }] },
    ];
    for (const b of wrong) assert.equal(parseHintRequest(b), null, JSON.stringify(b));
  });

  it("cuts long text and drops fields of the wrong type", () => {
    const parsed = parseHintRequest({
      ...body,
      code: "x".repeat(30_000),
      results: [{ name: "n".repeat(500), part: 0, passed: false, error: "e".repeat(5000) }],
      compileError: { not: "text" },
      timedOut: "yes",
      earlierHints: ["one", 2, "h".repeat(2000)],
    });
    assert.equal(parsed?.req.code.length, 20_000);
    assert.equal(parsed?.req.results[0].name.length, 200);
    assert.equal(parsed?.req.results[0].error?.length, 1000);
    assert.equal(parsed?.req.compileError, undefined);
    assert.equal(parsed?.req.timedOut, false);
    assert.deepEqual(parsed?.req.earlierHints?.map((h) => h.length), [3, 700]);
  });
});

describe("answerHint", () => {
  const { req } = parseHintRequest(body)!;
  const deps = (over: Partial<HintDeps>): HintDeps => ({
    live: async () => true,
    ask: async () => ({ ok: true, text: "What order would make this easier?" }),
    readReference: async () => "def merge_windows(windows):\n    merged = sorted(windows)\n    return merged",
    ...over,
  });

  it("returns the live hint", async () => {
    const res = await answerHint(problem, req, deps({}));
    assert.deepEqual(res, { hint: "What order would make this easier?", level: 1, source: "claude-code" });
  });

  it("uses the written hint, and asks nothing, when Claude Code isn't there", async () => {
    const res = await answerHint(problem, req, deps({ live: async () => false, ask: () => assert.fail("asked Claude Code") }));
    assert.equal(res.source, "written");
    assert.equal(res.hint, problem.parts[0].hints[0]);
    assert.equal(res.note, undefined);
  });

  it("falls back with a note when Claude Code fails", async () => {
    const res = await answerHint(problem, req, deps({ ask: async () => ({ ok: false, error: "Claude usage limit reached" }) }));
    assert.equal(res.source, "written");
    assert.match(res.note ?? "", /^Claude usage limit reached/);
  });

  it("falls back when the reply quotes the answer", async () => {
    const res = await answerHint(problem, req, deps({ ask: async () => ({ ok: true, text: "Start with `merged = sorted(windows)`." }) }));
    assert.equal(res.hint, problem.parts[0].hints[0]);
    assert.match(res.note ?? "", /gave away too much/);
  });
});

describe("fromThisApp", () => {
  const from = (h: Record<string, string>) => fromThisApp(new Headers(h));

  it("accepts the app's own page on this computer", () => {
    assert.ok(from({ host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" }));
    assert.ok(from({ host: "localhost:3000", origin: "http://localhost:3000" }));
    assert.ok(from({ host: "[::1]:3000" }));
  });

  it("refuses other sites and other host names", () => {
    assert.equal(from({ host: "127.0.0.1:3000", origin: "https://example.com" }), false);
    assert.equal(from({ host: "127.0.0.1:3000", origin: "null" }), false);
    assert.equal(from({ host: "127.0.0.1:3000", origin: "http://127.0.0.1:8080" }), false);
    assert.equal(from({ host: "127.0.0.1:3000", "sec-fetch-site": "cross-site" }), false);
    assert.equal(from({ host: "example.com", origin: "http://example.com" }), false);
    assert.equal(from({}), false);
  });
});
