import type { Ref } from "react";
import { Icon } from "./Icon.tsx";
import { passedBefore, summarize, type Interview } from "@/lib/interview.ts";
import type { Part } from "@/lib/types.ts";

/** How an interview went, shown above the problem once it ends and until it's closed. */
export function InterviewSummary({ interview, parts, onClose, cardRef }: { interview: Interview; parts: Part[]; onClose: () => void; cardRef: Ref<HTMLElement> }) {
  const { title, facts, solved, complete } = summarize(interview);
  return (
    <section className={`card summary ${solved ? "solved" : ""}`} aria-label="Interview summary" ref={cardRef}>
      <h2>{title}</h2>
      <p className="muted small">{facts}</p>
      {parts.map((part, i) => {
        const at = interview.passedAt[i];
        const before = passedBefore(interview, i);
        return (
          <div key={i} className={`result ${at === null && !before ? "" : "pass"}`}>
            <span className="mark">{at === null && !before ? "·" : <Icon name="check" size={15} />}</span>
            <span>
              {part.title}
              {" "}
              <span className="muted tiny">{before ? "passed before you started" : at === null ? "not passed" : `passed at ${Math.floor((at - interview.startedAt) / 60_000)} min`}</span>
            </span>
          </div>
        );
      })}
      {!complete && <p className="muted small">The coach is back, and your code is still here if you want to finish.</p>}
      <button className="btn" onClick={onClose}>Close summary</button>
    </section>
  );
}
