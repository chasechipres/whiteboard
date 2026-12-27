import type { RunTest } from "@/lib/runner.ts";
import type { TestResult } from "@/lib/types.ts";
import { Icon } from "./Icon.tsx";

/** What went in, what should come out and what did. An error in the code takes the place of the last two. */
function Details({ r }: { r: TestResult }) {
  const compared = r.expected !== undefined && r.got !== undefined;
  return (
    <dl className="io">
      {r.input && (<><dt>Input</dt><dd>{r.input}</dd></>)}
      {compared ? (
        <>
          <dt>Expected</dt><dd>{r.expected}</dd>
          <dt>Got</dt><dd className="got">{r.got}</dd>
        </>
      ) : (
        r.error && (<><dt>Error</dt><dd className="got">{r.error}</dd></>)
      )}
    </dl>
  );
}

/** One row per test. Once a run ends, failed ones move to the top and the first is open. */
export function Results({ tests, results, running, multipart }: { tests: RunTest[]; results: TestResult[]; running: boolean; multipart: boolean }) {
  const rows = tests.map((t) => ({ t, r: results.find((x) => x.name === t.name && x.part === t.part) }));
  if (!running) rows.sort((a, b) => Number(b.r?.passed === false) - Number(a.r?.passed === false));
  const first = running ? -1 : rows.findIndex((x) => x.r?.passed === false);
  return rows.map(({ t, r }, i) => {
    const name = `${multipart ? `Part ${t.part + 1}: ` : ""}${t.name}`;
    const key = `${t.part}-${t.name}`;
    if (!r || r.passed) {
      return (
        <div key={key} className={`result ${r ? "pass" : ""}`}>
          <span className="mark">{r ? <Icon name="check" size={15} /> : "·"}</span>
          <span>{name}{r && <span className="sr-only"> passed</span>}</span>
        </div>
      );
    }
    const short = r.expected !== undefined && r.got !== undefined && r.expected.length + r.got.length < 24 ? `expected ${r.expected}, got ${r.got}` : "";
    return (
      <details key={key} className={`result fail ${i === first ? "first" : ""}`} open={i === first}>
        <summary>
          <span className="mark"><Icon name="close" size={15} /></span>
          <span className="name">{name}<span className="sr-only"> failed</span></span>
          <span className="short">{short}</span>
          <Icon name="chevron" size={15} />
        </summary>
        <Details r={r} />
      </details>
    );
  });
}
