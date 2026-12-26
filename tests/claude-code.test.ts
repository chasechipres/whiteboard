import { strict as assert } from "node:assert";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { askClaudeCode, claudeCodeAvailable, createQueue, readReply, runCli } from "../lib/claudeCode.ts";

// A stand-in for the claude command: what it does depends on its first argument.
const FAKE = `#!/usr/bin/env node
const mode = process.argv[2];
if (mode === "--version") console.log("9.9.9 (Fake)");
else if (mode === "stubborn") { process.on("SIGTERM", () => {}); console.log("started"); setInterval(() => {}, 1000); }
else if (mode === "deaf") process.exit(3);
else if (mode === "env") console.log(String(process.env.ANTHROPIC_API_KEY));
else {
  let input = "";
  process.stdin.on("data", (d) => (input += d)).on("end", () => console.log(JSON.stringify({ result: "hint for " + input })));
}
`;

let dir = "";
before(() => {
  dir = mkdtempSync(join(tmpdir(), "fake-claude-"));
  writeFileSync(join(dir, "claude"), FAKE);
  chmodSync(join(dir, "claude"), 0o755);
  process.env.CLAUDE_BIN = join(dir, "claude");
});
after(() => {
  delete process.env.CLAUDE_BIN;
  rmSync(dir, { recursive: true });
});

describe("runCli", () => {
  it("kills a process that ignores being asked to stop", { timeout: 10_000 }, async () => {
    const r = await runCli(["stubborn"], "", { timeoutMs: 500, graceMs: 200 });
    assert.equal(r.stopped, "timeout");
    assert.equal(r.code, null);
  });

  it("survives a process that exits without reading its input", async () => {
    const r = await runCli(["deaf"], "x".repeat(2_000_000), { timeoutMs: 5000 });
    assert.equal(r.code, 3);
  });

  it("stops when the page that asked goes away", { timeout: 10_000 }, async () => {
    const page = new AbortController();
    setTimeout(() => page.abort(), 200);
    const r = await runCli(["stubborn"], "", { timeoutMs: 8000, graceMs: 200, signal: page.signal });
    assert.equal(r.stopped, "aborted");
  });

  it("keeps API keys away from the CLI", async () => {
    process.env.ANTHROPIC_API_KEY = "not-a-real-key";
    try {
      assert.equal((await runCli(["env"], "", { timeoutMs: 5000 })).stdout.trim(), "undefined");
    } finally {
      delete process.env.ANTHROPIC_API_KEY;
    }
  });
});

describe("claudeCodeAvailable", () => {
  it("notices when Claude Code is installed or removed", async () => {
    const real = process.env.CLAUDE_BIN;
    const t = Date.now();
    process.env.CLAUDE_BIN = join(dir, "missing");
    assert.equal((await claudeCodeAvailable(t)).ok, false);
    process.env.CLAUDE_BIN = real;
    assert.equal((await claudeCodeAvailable(t + 1000)).ok, false, "still cached");
    assert.deepEqual((await claudeCodeAvailable(t + 16_000)).ok, true);
    process.env.CLAUDE_BIN = join(dir, "missing");
    assert.equal((await claudeCodeAvailable(t + 20_000)).ok, true, "still cached");
    assert.equal((await claudeCodeAvailable(t + 10 * 60_000)).ok, false);
    process.env.CLAUDE_BIN = real;
  });
});

describe("askClaudeCode", () => {
  it("sends the prompt and returns the reply", async () => {
    assert.deepEqual(await askClaudeCode("this code"), { ok: true, text: "hint for this code" });
  });

  it("asks nothing when the page is already gone", async () => {
    assert.deepEqual(await askClaudeCode("late", AbortSignal.abort()), { ok: false, error: "The hint was cancelled" });
  });
});

describe("createQueue", () => {
  it("runs one job at a time and turns away more than can wait", async () => {
    const enqueue = createQueue({ maxWaiting: 1, maxPerMinute: 99 });
    let finish = () => {};
    const order: string[] = [];
    const first = enqueue(() => new Promise<void>((done) => (finish = done)).then(() => void order.push("first")));
    const second = enqueue(async () => void order.push("second"));
    assert.equal(enqueue(async () => assert.fail("no room")), null);
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(order, []);
    finish();
    await Promise.all([first, second]);
    assert.deepEqual(order, ["first", "second"]);
    assert.notEqual(enqueue(async () => undefined), null);
  });

  it("keeps going after a job fails", async () => {
    const enqueue = createQueue();
    await assert.rejects(enqueue(async () => Promise.reject(new Error("broken")))!);
    assert.equal(await enqueue(async () => "next"), "next");
  });

  it("limits how many start in a minute", async () => {
    let clock = 0;
    const enqueue = createQueue({ maxPerMinute: 2, now: () => clock });
    await enqueue(async () => 1);
    await enqueue(async () => 2);
    assert.equal(enqueue(async () => 3), null);
    clock = 60_000;
    assert.equal(await enqueue(async () => 3), 3);
  });
});

describe("readReply", () => {
  const done = { code: 0, stdout: "", stderr: "" };
  it("explains each way a call can go wrong", () => {
    const error = (r: Parameters<typeof readReply>[0]) => {
      const a = readReply(r);
      return a.ok ? "" : a.error;
    };
    assert.match(error({ ...done, stopped: "timeout", code: null }), /took too long/);
    assert.match(error({ ...done, code: 1, stderr: "You've hit your usage limit" }), /usage limit/);
    assert.match(error({ ...done, code: 2 }), /exited \(2\)/);
    assert.match(error({ ...done, stdout: "not json" }), /Couldn't read/);
    assert.equal(error({ ...done, stdout: '{"is_error":true,"result":"No."}' }), "No.");
  });
});
