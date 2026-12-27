import { strict as assert } from "node:assert";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { givesAwayTooMuch } from "../lib/coach.ts";
import { PROBLEMS, getProblem } from "../lib/problems/index.ts";
import { SOURCES } from "../lib/problems/sources.ts";

const root = join(import.meta.dirname, "..");

describe("problem set", () => {
  it("has unique ids", () => {
    const ids = PROBLEMS.map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("finds problems by id", () => {
    assert.equal(getProblem("merge-windows")?.title, "Merge Maintenance Windows");
    assert.equal(getProblem("nope"), undefined);
  });

  for (const p of PROBLEMS) {
    describe(p.id, () => {
      it("has a reference solution", () => {
        assert.ok(existsSync(join(root, "solutions", `${p.id}.py`)));
      });

      it("has starter code, an intro and at least one topic", () => {
        assert.ok(p.starter.trim());
        assert.ok(p.intro.trim());
        assert.ok(p.topics.length > 0);
      });

      it("matches its kind: multi-part builds have more than one part", () => {
        assert.equal(p.kind === "multipart", p.parts.length > 1);
      });

      p.parts.forEach((part, i) => {
        it(`part ${i + 1} has tests with unique names and four written hints`, () => {
          assert.ok(part.tests.length > 0);
          const names = part.tests.map((t) => t.name);
          assert.equal(new Set(names).size, names.length);
          assert.equal(part.hints.length, 4);
          for (const h of part.hints) assert.ok(h.trim().length > 10);
        });

        it(`part ${i + 1}'s Plan hint is one next step, not the recipe`, () => {
          const plan = part.hints[2];
          assert.ok(plan.split(/[.!?](?=\s|$)/).filter((s) => s.trim()).length <= 2, "more than two sentences");
          assert.ok(plan.split(/\s+/).length <= 35, "more than 35 words");
          const reference = readFileSync(join(root, "solutions", `${p.id}.py`), "utf8");
          assert.equal(givesAwayTooMuch(plan, { problem: p, part: i, level: 3, code: p.starter, reference }), false);
        });
      });
    });
  }
});

describe("reported companies", () => {
  it("only names companies for problems that exist, each with a dated public page", () => {
    for (const [id, sources] of Object.entries(SOURCES)) {
      assert.ok(getProblem(id), `${id} isn't a problem`);
      assert.ok(sources.length > 0, `${id} has an empty list`);
      for (const s of sources) {
        assert.match(s.url, /^https:\/\//);
        assert.match(s.dated, /^20\d\d-\d\d$/);
      }
    }
  });

  it("names a company on a problem exactly when it has a source", () => {
    for (const p of PROBLEMS) {
      const companies = (SOURCES[p.id] ?? []).map((s) => s.company);
      assert.equal(Boolean(p.inspiredBy), companies.length > 0, p.id);
      for (const c of companies) assert.ok(p.inspiredBy?.includes(c), `${p.id} doesn't name ${c}`);
    }
  });
});

describe("reference solutions stay on the server", () => {
  const files = (dir: string): string[] =>
    readdirSync(join(root, dir)).flatMap((name) => {
      const rel = join(dir, name);
      return statSync(join(root, rel)).isDirectory() ? files(rel) : [rel];
    });

  it("only the hint route reads solutions/", () => {
    const readers = ["app", "components", "lib"]
      .flatMap(files)
      .filter((f) => /\.(ts|tsx)$/.test(f) && /["'`/]solutions["'`/]/.test(readFileSync(join(root, f), "utf8")));
    assert.deepEqual(readers, [join("app", "api", "hint", "route.ts")]);
  });
});
