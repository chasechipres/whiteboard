import Editor, { type BeforeMount } from "@monaco-editor/react";
import { useSyncExternalStore } from "react";
import type { Player } from "@/lib/replays/player.ts";
import type { Theme } from "@/lib/theme.ts";
import { Icon } from "./Icon.tsx";

const never = () => () => {};

/** Something about the replay that's on, kept up to date. Null when there's none. */
export function usePlayer<T>(player: Player | null, read: (p: Player) => T): T | null {
  return useSyncExternalStore(player?.subscribe ?? never, () => (player ? read(player) : null), () => null);
}

/** The replay's code. It has its own editor, so typing in it redraws nothing else. */
export function ReplayCode({ player, theme, beforeMount, options }: { player: Player; theme: Theme; beforeMount: BeforeMount; options: object }) {
  const code = usePlayer(player, (p) => p.code)!;
  return <Editor height="100%" language="python" theme={theme} beforeMount={beforeMount} value={code} options={options} loading={null} />;
}

/** Play or pause, one step back or forward, and a line to drag to any moment. Moving by hand pauses the replay. */
export function ReplayBar({ player, onExit }: { player: Player; onExit: () => void }) {
  const at = usePlayer(player, (p) => p.at)!;
  const playing = usePlayer(player, (p) => p.playing);
  const { count, name } = usePlayer(player, (p) => p.scene)!;
  const { beats, length } = player;
  const over = at >= length && !playing;
  const place = (ms: number) => ({ "--at": ms / length }) as React.CSSProperties;

  return (
    <section className="replay-bar" aria-label="Replay controls">
      <div className="replay-buttons">
        <button className="btn ghost icon-btn" aria-label="Previous step" title="Previous step" disabled={at <= 0} onClick={() => player.step(-1)}>
          <Icon name="previous" size={18} />
        </button>
        <button className="btn primary icon-btn" autoFocus aria-label={playing ? "Pause" : over ? "Play again" : "Play"} title={playing ? "Pause" : over ? "Play again" : "Play"} onClick={() => (playing ? player.pause() : player.play())}>
          <Icon name={playing ? "pause" : over ? "reset" : "play"} size={18} />
        </button>
        <button className="btn ghost icon-btn" aria-label="Next step" title="Next step" disabled={at >= length} onClick={() => player.step(1)}>
          <Icon name="next" size={18} />
        </button>
      </div>
      <div className="scrub" style={place(at)}>
        {beats.map((b, i) => b.step.type !== "code" && <span key={i} className={`mark ${b.step.type}`} style={place(b.start)} />)}
        <input
          type="range"
          min={0}
          max={length}
          step="any"
          value={at}
          aria-label="Replay position"
          aria-valuetext={`Step ${count} of ${beats.length}, ${name}`}
          onChange={(e) => player.seek(e.target.valueAsNumber)}
          onKeyDown={(e) => {
            const by = { ArrowLeft: -1000, ArrowDown: -1000, ArrowRight: 1000, ArrowUp: 1000 }[e.key];
            if (!by) return;
            e.preventDefault();
            player.seek(at + by);
          }}
        />
      </div>
      <p className="replay-at"><span className="muted">{count} of {beats.length}</span> <span>{name}</span></p>
      <button className="btn exit" aria-label="Exit replay" onClick={onExit}>Exit<span className="label">replay</span></button>
    </section>
  );
}
