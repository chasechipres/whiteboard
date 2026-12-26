import type { Ref } from "react";
import { clock, summarize, type Interview } from "@/lib/interview.ts";
import type { Part } from "@/lib/types.ts";

/** How an interview went, shown above the problem once it ends and until it's closed. */
export function InterviewSummary({ interview, parts, onClose, cardRef }: { interview: Interview; parts: Part[]; onClose: () => void; cardRef: Ref<HTMLElement> }) {
  const { title, facts, solved } = summarize(interview);
  return (
    <section className={`card summary ${solved ? "solved" : ""}`} aria-label="Interview summary" ref={cardRef}>
      <h2>{title}</h2>
      <p className="muted small">{facts}</p>
      {parts.map((part, i) => {
        const at = interview.passedAt[i];
        return (
          <div key={i} className={`result ${at === null ? "" : "pass"}`}>
            <span className="mark">{at === null ? "·" : "✓"}</span>
            <span>
              {part.title}
              <span className="muted tiny"> {at === null ? "not passed" : `passed after ${clock(at - interview.startedAt)}`}</span>
            </span>
          </div>
        );
      })}
      {!solved && <p className="muted small">The coach is back below, and your code is still here if you want to finish.</p>}
      <button className="btn" onClick={onClose}>Close summary</button>
    </section>
  );
}
