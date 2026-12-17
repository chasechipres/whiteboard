"use client";
import Link from "next/link";
import { Mascot } from "./Mascot.tsx";
import { useProgress } from "./StatsBar.tsx";
import { today, weakTopics } from "@/lib/progress.ts";

type Item = {
  id: string;
  title: string;
  kind: "classic" | "multipart";
  difficulty: string;
  topics: string[];
  parts: number;
  inspiredBy?: string;
};

type ReplayItem = { id: string; title: string; blurb: string; kind: "scripted" | "recorded" };

export function Home({ problems, replays }: { problems: Item[]; replays: ReplayItem[] }) {
  const p = useProgress();
  const doneToday = p?.days[today()] ?? 0;
  const weak = p ? weakTopics(p).slice(0, 3).map((w) => w.topic) : [];
  const allTopics = Array.from(new Set(problems.flatMap((x) => x.topics)));
  const next =
    problems.find((x) => weak.some((w) => x.topics.includes(w)) && (p?.problems[x.id]?.partsDone ?? 0) < x.parts) ??
    problems.find((x) => (p?.problems[x.id]?.partsDone ?? 0) < x.parts) ??
    problems[0];

  const card = (x: Item) => {
    const done = p?.problems[x.id]?.partsDone ?? 0;
    return (
      <Link key={x.id} href={`/practice/${x.id}`} className={`card problem ${done >= x.parts ? "solved" : ""}`}>
        <div className="row">
          <strong>{x.title}</strong>
          <span className={`pill ${x.difficulty}`}>{x.difficulty}</span>
        </div>
        <div className="dots" aria-label={`${done} of ${x.parts} parts done`}>
          {Array.from({ length: x.parts }, (_, i) => (
            <span key={i} className={i < done ? "on" : ""} />
          ))}
        </div>
        <div className="muted small">{x.topics.join(" · ")}</div>
        {x.inspiredBy && <div className="muted tiny">{x.inspiredBy}</div>}
      </Link>
    );
  };

  return (
    <main className="home">
      <section className="hero card">
        <Mascot size={64} mood={doneToday ? "cheer" : "calm"} />
        <div>
          <h1>{doneToday ? "Nice work today." : "Ready for today's 15 minutes?"}</h1>
          <p className="muted">
            Daily goal: one part solved. {doneToday ? `You've solved ${doneToday} part${doneToday === 1 ? "" : "s"} today.` : "Fewer hints earn more XP."}
          </p>
        </div>
        <Link href={`/practice/${next.id}`} className="btn primary">
          Start: {next.title}
        </Link>
      </section>

      {replays.length > 0 && (
        <section>
          <h2>Watch the coach</h2>
          <p className="muted small">Short replays: an attempt is typed, the real tests run in your browser, and the coach steps in.</p>
          <div className="grid">
            {replays.map((r) => (
              <Link key={r.id} href={`/practice/${r.id}?replay=1`} className="card problem replay-card">
                <div className="row">
                  <strong>{r.title}</strong>
                  <span className="pill replay">{r.kind === "recorded" ? "recorded" : "replay"}</span>
                </div>
                <div className="muted small">{r.blurb}</div>
                <div className="tiny watch">▶ Watch</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>Skill tree</h2>
        <div className="tree">
          {allTopics.map((t) => {
            const s = p?.topics[t];
            const pct = s ? Math.round((100 * s.solved) / Math.max(1, s.attempts)) : 0;
            return (
              <span key={t} className={`node ${weak.includes(t) ? "weak" : ""} ${s?.solved ? "lit" : ""}`} title={s ? `${s.solved} solved, ${s.hints} hints` : "Not started"}>
                {t}
                {s ? <em>{pct}%</em> : null}
              </span>
            );
          })}
        </div>
        <p className="muted tiny">Branches that glow coral need review: you used more hints there.</p>
      </section>

      <section>
        <h2>Multi-part builds</h2>
        <p className="muted small">Interview-style: each part adds a requirement and opens when the last one passes.</p>
        <div className="grid">{problems.filter((x) => x.kind === "multipart").map(card)}</div>
      </section>

      <section>
        <h2>Pattern drills</h2>
        <div className="grid">{problems.filter((x) => x.kind === "classic").map(card)}</div>
      </section>
    </main>
  );
}
