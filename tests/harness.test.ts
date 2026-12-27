// What a failed test and the input tab report, from the same Python the browser runs.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { before, describe, it } from "node:test";
import { loadPyodide } from "pyodide";

type Event = { type: string; [key: string]: unknown };
type Call = (code: string, extra: string, report: (m: string) => void) => void;
let runAll: Call;
let runInput: Call;

const collect = (go: Call, code: string, extra: string) => {
  const events: Event[] = [];
  go(code, extra, (m) => events.push(JSON.parse(m)));
  return events;
};
const fail = (code: string, test: string) => {
  const result = collect(runAll, code, JSON.stringify([{ name: "t", part: 0, code: test }])).find((e) => e.type === "test")!;
  assert.equal(result.passed, false);
  return result;
};
const typed = (code: string, input: string) => collect(runInput, code, input);

before(async () => {
  const py = await loadPyodide();
  py.runPython(readFileSync(join(import.meta.dirname, "..", "public", "runner", "harness.py"), "utf8"));
  runAll = py.globals.get("run_all");
  runInput = py.globals.get("run_input");
});

describe("a failed test", () => {
  it("shows the arguments and both sides of the check", () => {
    const r = fail("def add(a, b):\n    return a - b\n", "assert add(2, 3) == 5");
    assert.deepEqual([r.input, r.expected, r.got], ["a = 2\nb = 3", "5", "-1"]);
    assert.equal(r.error, "Assertion failed -> assert add(2, 3) == 5"); // the coach still reads this line
  });

  it("shows just the value when there's one argument, and what came back after any wrapping", () => {
    const r = fail("def pairs(xs):\n    return [[1, 2]]\n", "assert [tuple(p) for p in pairs([3, 4])] == [(3, 4)]");
    assert.deepEqual([r.input, r.expected, r.got], ["[3, 4]", "[(3, 4)]", "[(1, 2)]"]);
  });

  it("shows the steps on an object, earlier checks included", () => {
    const code = "class Box:\n    def __init__(self): self.v = 0\n    def put(self, v): self.v = v\n    def get(self): return self.v\n";
    const r = fail(code, "b = Box()\nassert b.get() == 0\nb.put(4)\nassert b.get() == 5");
    assert.deepEqual([r.input, r.expected, r.got], ["b = Box()\nb.get()\nb.put(4)\nb.get()", "5", "4"]);
  });

  it("has no expected and got when the code raised, even after a check that passed", () => {
    const r = fail("def f(x):\n    return 10 // x\n", "assert f(5) == 2\nf(0)");
    assert.equal(r.expected, undefined);
    assert.equal(r.got, undefined);
    assert.match(String(r.error), /ZeroDivisionError.*your code, line 2/);
  });

  it("runs each side once", () => {
    const events = collect(runAll, "n = [0]\ndef f():\n    n[0] += 1\n    print(n[0])\n    return n[0]\n", JSON.stringify([{ name: "t", part: 0, code: "assert f() == 1" }]));
    assert.equal(events.find((e) => e.type === "test")!.passed, true);
    assert.equal(events.find((e) => e.type === "stdout")!.text, "1\n");
  });

  it("cuts a very long value", () => {
    const r = fail("def f(n):\n    return list(range(n))\n", "assert f(5000) == []");
    assert.ok(String(r.got).length <= 301);
  });
});

describe("the input tab", () => {
  const code = "def double(x):\n    print('hi')\n    return x * 2\n";
  it("reports the last line's value and what was printed", () => {
    const events = typed(code, "y = double(2)\ndouble(y)");
    assert.equal(events.find((e) => e.type === "value")!.value, "8");
    assert.equal(events.find((e) => e.type === "stdout")!.text, "hi\nhi\n");
  });
  it("reports no value for a line without one", () => {
    assert.equal(typed(code, "y = 1").find((e) => e.type === "value")!.value, null);
  });
  it("says whose line went wrong", () => {
    assert.match(String(typed(code, "double(").find((e) => e.type === "input-error")!.error), /SyntaxError.*your input, line 1/);
    assert.match(String(typed(code, "nope()").find((e) => e.type === "input-error")!.error), /NameError.*your input, line 1/);
    assert.match(String(typed("def f(x):\n    return x[0]\n", "f([])").find((e) => e.type === "input-error")!.error), /IndexError.*your code, line 2/);
  });
  it("says when the code itself doesn't run", () => {
    assert.deepEqual(typed("def f(:", "f()").map((e) => e.type), ["compile", "stdout"]);
  });
});
