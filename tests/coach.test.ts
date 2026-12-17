import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { COACH_SYSTEM_PROMPT, buildHintPrompt, guardHint } from "../lib/coach.ts";
import { getProblem } from "../lib/problems/index.ts";
import type { HintRequest } from "../lib/types.ts";

describe("guardHint", () => {
  it("keeps a short prose hint as it is", () => {
    const hint = "What would you need to know about the previous window to decide whether to merge?";
    assert.equal(guardHint(hint), hint);
  });

  it("drops empty replies", () => {
    assert.equal(guardHint("   \n "), null);
  });

  it("drops a fenced block with more than one line of code", () => {
    assert.equal(guardHint("Try this:\n```python\nwindows.sort()\nreturn windows\n```"), null);
  });

  it("turns a one-line fenced snippet into inline code", () => {
    assert.equal(guardHint("Look at\n```python\nwindows.sort()\n```\nfirst."), "Look at\n`windows.sort()`\nfirst.");
  });

  it("drops unfenced code that spans several lines", () => {
    const dump = "Here is the idea:\ndef merge_windows(w):\n    w.sort()\n    return w";
    assert.equal(guardHint(dump), null);
  });

  it("allows a single code-like line", () => {
    assert.notEqual(guardHint("Your loop is close.\nreturn result\nCheck what happens to the last window."), null);
  });

  it("trims long replies at a word boundary", () => {
    const out = guardHint("word ".repeat(300));
    assert.ok(out);
    assert.ok(out.length <= 701);
    assert.ok(out.endsWith("…"));
  });
});

describe("buildHintPrompt", () => {
  const problem = getProblem("merge-windows")!;
  const req: HintRequest = {
    problemId: problem.id,
    part: 0,
    level: 2,
    code: "def merge_windows(windows):\n    return windows",
    results: [
      { name: "touching", part: 0, passed: false, error: "AssertionError" },
      { name: "empty", part: 0, passed: true },
    ],
    trigger: "button",
  };

  it("asks for exactly the requested level", () => {
    assert.match(buildHintPrompt(problem, req, null), /Give one Concept hint now\.$/);
  });

  it("includes failing tests and numbered code", () => {
    const prompt = buildHintPrompt(problem, req, null);
    assert.match(prompt, /1 passing, 1 failing/);
    assert.match(prompt, /- touching: AssertionError/);
    assert.match(prompt, /  2 \|     return windows/);
  });

  it("marks the reference solution as private when there is one", () => {
    assert.match(buildHintPrompt(problem, req, "SECRET"), /never reveal it\):\nSECRET/);
    assert.doesNotMatch(buildHintPrompt(problem, req, null), /Reference solution/);
  });

  it("describes an unprompted nudge differently from a button press", () => {
    assert.match(buildHintPrompt(problem, { ...req, trigger: "repeat-fail" }, null), /failed twice in a row/);
    assert.match(buildHintPrompt(problem, { ...req, trigger: "idle" }, null), /idle for a while/);
  });

  it("keeps the system prompt strict about not solving", () => {
    assert.match(COACH_SYSTEM_PROMPT, /Teach, never solve/);
    assert.match(COACH_SYSTEM_PROMPT, /Never quote it/);
  });
});
