"use client";
import { useRef } from "react";
import { MIN, resize, type Pane, type Side } from "@/lib/panes.ts";

const NAMES: Record<Side, string> = { left: "Problem panel size", right: "Coach panel size", bottom: "Tests panel size" };
const STEP = 32;

/** The edge between two panels. Drag it, or focus it and use the arrow keys. Enter or a double click folds the panel. */
export function Divider({ side, pane, onChange }: { side: Side; pane: Pane; onChange: (pane: Pane) => void }) {
  const drag = useRef<{ from: number; size: number } | null>(null);
  const flat = side === "bottom";
  const room = () => (flat ? window.innerHeight : window.innerWidth);
  // Dragging right grows the left panel and shrinks the right one; dragging up grows the bottom one.
  const sign = side === "left" ? 1 : -1;
  const spot = (e: React.PointerEvent) => (flat ? e.clientY : e.clientX);
  const fold = () => onChange({ ...pane, folded: !pane.folded });

  return (
    <div
      className={`divider ${side}`}
      role="separator"
      tabIndex={0}
      aria-label={NAMES[side]}
      aria-orientation={flat ? "horizontal" : "vertical"}
      aria-valuenow={pane.folded ? 0 : pane.size}
      aria-valuemin={0}
      aria-valuetext={pane.folded ? "folded" : `${pane.size} pixels`}
      title="Drag to resize, double-click to fold"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { from: spot(e), size: pane.folded ? 0 : pane.size };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d && Math.abs(spot(e) - d.from) > 2) onChange(resize(pane, side, d.size + sign * (spot(e) - d.from), room()));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onDoubleClick={fold}
      onKeyDown={(e) => {
        const grow = side === "left" ? "ArrowRight" : side === "right" ? "ArrowLeft" : "ArrowUp";
        const shrink = side === "left" ? "ArrowLeft" : side === "right" ? "ArrowRight" : "ArrowDown";
        if (e.key === "Enter") fold();
        else if (e.key === grow) onChange(pane.folded ? { ...pane, folded: false } : resize(pane, side, pane.size + STEP, room()));
        else if (e.key === shrink && !pane.folded) onChange(pane.size <= MIN[side] ? { ...pane, folded: true } : resize(pane, side, pane.size - STEP, room()));
        else return;
        e.preventDefault();
      }}
    />
  );
}
