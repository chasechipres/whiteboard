"use client";
import { useEffect, useState } from "react";

/** Time left until the deadline, as mm:ss. It ticks on its own, so the rest of the page doesn't redraw every second. */
export function Countdown({ deadline }: { deadline: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, deadline - now);
  const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
  return <span>{`${two(left / 60_000)}:${two((left % 60_000) / 1000)}`}</span>;
}
