"use client";
import { useEffect, useState } from "react";
import { PROGRESS_EVENT, levelFor, loadProgress, type Progress } from "@/lib/progress.ts";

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

export function StatsBar() {
  const p = useProgress();
  if (!p) return <div className="stats" />;
  const lv = levelFor(p.xp);
  return (
    <div className="stats" aria-label="Your progress">
      <span className="chip streak" title="Days in a row with at least one part solved (one free miss a week)">
        🔥 {p.streak}<span className="unit"> day{p.streak === 1 ? "" : "s"}</span>
      </span>
      <span className="chip level" title={`${lv.into} of ${lv.next} XP to the next level`}>
        Level {lv.level}
        <span className="bar"><span style={{ width: `${lv.into}%` }} /></span>
      </span>
      <span className="chip xp">{p.xp} XP</span>
    </div>
  );
}
