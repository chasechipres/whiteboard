import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { getProblem } from "../lib/problems/index.ts";
import { REPLAYS, getReplay } from "../lib/replays/index.ts";
import { typingFrames } from "../lib/replays/typing.ts";

describe("typingFrames", () => {
  it("ends on the target and only grows while typing", () => {
    const frames = typingFrames("def f():\n    pass\n", "def f():\n    x = 1\n    return x\n");
    assert.equal(frames.at(-1), "def f():\n    x = 1\n    return x\n");
    for (let i = 2; i < frames.length; i++) assert.ok(frames[i].length > frames[i - 1].length);
  });

  it("types indentation after a newline in one frame", () => {
    const frames = typingFrames("a\n", "a\n    b\n", 1);
    assert.ok(!frames.some((f) => /\n {1,3}\n$/.test(f)));
  });

  it("removes old text before typing the new text", () => {
    assert.deepEqual(typingFrames("x = 10", "x = 2"), ["x = ", "x = 2"]);
  });

  it("does nothing when the code hasn't changed", () => {
    assert.deepEqual(typingFrames("same", "same"), []);
  });
});

describe("replays", () => {
  it("has a replay for a few one-part problems", () => {
    assert.ok(REPLAYS.length >= 3);
    for (const r of REPLAYS) assert.equal(getProblem(r.problemId)?.parts.length, 1);
    assert.equal(getReplay("merge-windows")?.problemId, "merge-windows");
  });

  for (const r of REPLAYS) {
    it(`${r.problemId}: hints match the written ladder and code keeps the starter's signature`, () => {
      const problem = getProblem(r.problemId)!;
      const signature = problem.starter.split("\n")[0];
      for (const step of r.steps) {
        if (step.type === "code") assert.ok(step.code.startsWith(signature));
        if (step.type === "hint" && r.kind === "scripted") assert.equal(step.text, problem.parts[0].hints[step.level - 1]);
      }
      assert.equal(r.steps.at(-1)?.type, "run");
    });
  }
});
