import { useEffect, useRef } from "react";
import { HINT_COST, history, type CoachMsg, type RunMark } from "@/lib/progress.ts";
import { DEMO, REPO_URL } from "@/lib/site.ts";
import { HINT_LEVEL_NAMES, type HintLevel } from "@/lib/types.ts";
import { Icon } from "./Icon.tsx";
import { Mascot } from "./Mascot.tsx";

const LEVELS = [1, 2, 3, 4] as HintLevel[];
const STOPPED = { error: "your code didn't run", slow: "stopped at the time limit" };

function Run({ run }: { run: RunMark }) {
  const clean = !run.stopped && run.passed === run.total;
  return (
    <div className={`step run ${clean ? "clean" : ""}`}>
      <span className="badge">{clean ? <Icon name="check" size={14} /> : run.n}</span>
      <div>
        <strong>Run {run.n}</strong> <span className="muted">{run.stopped ? STOPPED[run.stopped] : `${run.passed} of ${run.total} pass`}</span>
        {run.same && <div className="muted small">Same test failing as before</div>}
      </div>
    </div>
  );
}

/** The coach: which hint steps are used, then the part's runs and hints in the order they happened. */
export function CoachPanel(props: {
  /** Runs and hints for each part on show, in order. */
  parts: { runs: RunMark[]; hints: CoachMsg[] }[];
  level: number;
  status: string;
  solved: boolean;
  asking: boolean;
  /** What a replay says it is, while one plays. */
  replayNote: string | null;
  onAsk: () => void;
  fold: React.ReactNode;
}) {
  const { parts, level, status, solved, asking, replayNote, onAsk, fold } = props;
  const steps = parts.flatMap(({ runs, hints }) => history(runs, hints));
  const feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [steps.length]);

  return (
    <div className="coach">
      <div className="coach-head">
        <div className="row">
          <h2>Coach</h2>
          {fold}
        </div>
        <p className="muted tiny">{status}{DEMO && <>. <a href={REPO_URL}>How it works</a></>}</p>
        <ol className="ladder" aria-label="Hint steps">
          {LEVELS.map((l) => (
            <li key={l} className={l <= level ? "used" : ""}>
              {HINT_LEVEL_NAMES[l]}
              {l <= level && <span className="sr-only"> (used)</span>}
            </li>
          ))}
        </ol>
      </div>
      <div className="feed" ref={feed}>
        {replayNote && <p className="muted small">{replayNote}</p>}
        {!replayNote && steps.length === 0 && (
          <div className="step">
            <Mascot size={28} mood={solved ? "cheer" : "calm"} />
            <p className="muted">
              I'll stay quiet while you work. Ask for a hint any time, or I'll offer a nudge if the same test fails twice or you pause for a while.
            </p>
          </div>
        )}
        <div className="hints" role="log" aria-label="Hints and runs">
          {steps.map((s, i) =>
            s.kind === "run" ? (
              <Run key={i} run={s.run} />
            ) : s.kind === "more" ? (
              <p key={i} className="more-runs muted small">{s.count} earlier run{s.count === 1 ? "" : "s"}</p>
            ) : (
              <div key={i} className="step">
                <Mascot size={28} mood={solved ? "cheer" : "calm"} />
                <div className="bubble">
                  <div className="tiny">
                    {s.hint.auto ? "Free nudge, you seemed stuck" : HINT_LEVEL_NAMES[s.hint.level]}
                    {s.hint.source === "claude-code" ? " · live" : " · written"}
                  </div>
                  <p>{s.hint.text}</p>
                  {s.hint.note && <div className="tiny">{s.hint.note}</div>}
                </div>
              </div>
            ),
          )}
        </div>
      </div>
      {!solved && !replayNote && (
        <div className="ask">
          <button className="btn" onClick={onAsk} disabled={asking || level >= 4}>
            {asking ? "Thinking…" : level >= 4 ? "That's every hint for this part" : (
              <>{HINT_LEVEL_NAMES[(level + 1) as HintLevel]} hint <span className="muted">−{HINT_COST} XP</span></>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
