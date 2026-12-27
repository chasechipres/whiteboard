"use client";
import { useEffect, useState } from "react";
import { clock } from "@/lib/interview.ts";

/**
 * Time left until the deadline, as mm:ss. It ticks on its own, so the rest of the page doesn't redraw every second.
 * It turns red once no more than `low` minutes are left.
 * onMinute gets the minutes left, rounded up, each time that changes: 0 means time is up.
 */
export function Countdown({ deadline, low, onMinute }: { deadline: number; low: number; onMinute: (left: number) => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, deadline - now);
  const minutes = Math.ceil(left / 60_000);
  useEffect(() => onMinute(minutes), [minutes]);
  return <span className={`countdown ${minutes <= low ? "low" : ""}`} role="timer" aria-label="Time left">{clock(left)}</span>;
}
