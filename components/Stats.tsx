"use client";
import { useEffect, useState } from "react";
import { PROGRESS_EVENT, levelFor, loadProgress, today, type Progress } from "@/lib/progress.ts";

export function useProgress() {
  const [p, setP] = useState<Progress | null>(null);
  useEffect(() => {
    const read = () => setP(loadProgress());
    read();
    window.addEventListener(PROGRESS_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return p;
}

/** The last seven days, today last: a filled dot for each day with a part solved. */
export function Streak({ p }: { p: Progress | null }) {
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i));
  return (
    <div className="streak" title="Days in a row with at least one part solved (one free miss a week)">
      <strong>
        {p?.streak ?? 0} day{p?.streak === 1 ? "" : "s"}
        <span className="wide-only"> in a row</span>
      </strong>
      <div className="week" aria-hidden="true">
        {days.map((d, i) => (
          <span key={i} className={p?.days[today(d)] ? "on" : ""}>
            {p && d.toLocaleDateString("en-US", { weekday: "narrow" })}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Level({ p }: { p: Progress | null }) {
  const lv = levelFor(p?.xp ?? 0);
  return (
    <div className="level">
      <div className="row">
        <strong>Level {lv.level}</strong>
        <span className="muted small">{lv.into} of {lv.next} XP</span>
      </div>
      <span className="bar"><span style={{ width: `${lv.into}%` }} /></span>
    </div>
  );
}
