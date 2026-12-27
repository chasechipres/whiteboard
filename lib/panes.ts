// Sizes of the problem page's panels. Dragging one well under its smallest useful size folds it away.
export type Side = "left" | "right" | "bottom";
export type Pane = { size: number; folded: boolean };
export type Panes = Record<Side, Pane>;

export const PANES_KEY = "whiteboard-panes";
export const MIN: Record<Side, number> = { left: 260, right: 270, bottom: 150 };
/** The most of the window each panel can take, so the editor always keeps some. */
export const MOST: Record<Side, number> = { left: 0.36, right: 0.36, bottom: 0.7 };

export const defaultPanes = (): Panes => ({
  left: { size: 348, folded: false },
  right: { size: 356, folded: false },
  bottom: { size: 330, folded: false },
});

/** The panel after it's dragged to `size` in a window with `room` pixels along that direction. */
export function resize(pane: Pane, side: Side, size: number, room: number): Pane {
  if (size < MIN[side] * 0.6) return { ...pane, folded: true };
  return { size: Math.round(Math.max(MIN[side], Math.min(size, room * MOST[side]))), folded: false };
}

/** Reads saved sizes, ignoring anything that isn't one. */
export function readPanes(raw: string | null): Panes {
  const panes = defaultPanes();
  try {
    const saved = JSON.parse(raw ?? "{}");
    for (const side of Object.keys(panes) as Side[]) {
      const { size, folded } = saved?.[side] ?? {};
      if (Number.isFinite(size) && size >= MIN[side]) panes[side].size = size;
      panes[side].folded = folded === true;
    }
  } catch {
    // Not JSON: keep the defaults.
  }
  return panes;
}
