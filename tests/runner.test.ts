import { strict as assert } from "node:assert";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { NOT_RUNNING, PyRunner, type PyStatus, type RunEvent } from "../lib/runner.ts";

/** Stands in for the browser's Worker: the test plays the worker's side by hand. */
class FakeWorker extends EventTarget {
  static all: FakeWorker[] = [];
  sent: { id: number; code: string }[] = [];
  terminated = false;
  constructor() {
    super();
    FakeWorker.all.push(this);
  }
  postMessage(m: { id: number; code: string }) {
    this.sent.push(m);
  }
  terminate() {
    this.terminated = true;
  }
  say(data: unknown) {
    this.dispatchEvent(Object.assign(new Event("message"), { data }));
  }
}
const latest = () => FakeWorker.all.at(-1)!;

describe("PyRunner", () => {
  const seen: PyStatus[] = [];
  let events: RunEvent[] = [];
  let runner: PyRunner;
  const run = () => runner.run("x = 1", [], (e) => events.push(e));

  beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout"] });
    (globalThis as { Worker?: unknown }).Worker = FakeWorker;
    FakeWorker.all = [];
    seen.length = 0;
    events = [];
    runner = new PyRunner((s) => seen.push(s));
  });
  afterEach(() => {
    runner.dispose();
    mock.timers.reset();
    delete (globalThis as { Worker?: unknown }).Worker;
  });

  it("waits for Python, then runs and passes results on", async () => {
    const done = run();
    assert.equal(latest().sent.length, 0);
    mock.timers.tick(20_000); // a slow load doesn't use up the run's time
    latest().say({ type: "ready" });
    const { id } = latest().sent[0];
    latest().say({ id, type: "test", name: "a", part: 0, passed: true });
    latest().say({ id: id + 1, type: "test", name: "someone else's", part: 0, passed: true });
    latest().say({ id, type: "done" });
    await done;
    assert.deepEqual(events.map((e) => e.type), ["test", "done"]);
    assert.deepEqual(seen, ["loading", "ready"]);
  });

  it("runs typed input and passes its value on", async () => {
    latest().say({ type: "ready" });
    const done = runner.runInput("x = 1", "x + 1", (e) => events.push(e));
    const sent = latest().sent[0] as { id: number; code: string; input?: string; tests?: unknown };
    assert.deepEqual([sent.input, sent.tests], ["x + 1", undefined]);
    latest().say({ id: sent.id, type: "value", value: "2" });
    latest().say({ id: sent.id, type: "done" });
    await done;
    assert.deepEqual(events[0], { type: "value", value: "2" });
  });

  it("ends a waiting run right away when Python fails to load", async () => {
    const done = run();
    latest().say({ type: "fatal", error: "no pyodide" });
    await done;
    assert.deepEqual(events, [{ type: "fatal", error: NOT_RUNNING }]);
    assert.equal(runner.status, "failed");
  });

  it("treats a worker that can't start as a failed load, and tries again when asked", async () => {
    latest().dispatchEvent(new Event("error"));
    assert.equal(runner.status, "failed");
    await run();
    assert.equal(events[0].type, "fatal");
    runner.retry();
    assert.equal(FakeWorker.all.length, 2);
    latest().say({ type: "ready" });
    assert.equal(runner.status, "ready");
  });

  it("starts nothing new once the page is gone", async () => {
    latest().say({ type: "ready" });
    const done = run();
    runner.dispose();
    mock.timers.tick(8000);
    await done;
    assert.equal(FakeWorker.all.length, 1);
  });

  it("stops a run at the time limit and starts a fresh worker", async () => {
    latest().say({ type: "ready" });
    const first = latest();
    const done = run();
    mock.timers.tick(8000);
    await done;
    assert.deepEqual(events, [{ type: "timeout", seconds: 8 }]);
    assert.ok(first.terminated);
    assert.notEqual(latest(), first);
    first.say({ type: "ready" }); // a late message from the old worker changes nothing
    assert.equal(runner.status, "loading");
  });
});
