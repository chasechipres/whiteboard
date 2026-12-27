"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FILTERS_KEY, NO_FILTERS, matches, readFilters, topicName, writeFilters, type Filters } from "@/lib/catalog.ts";
import { highlight } from "@/lib/highlight.ts";
import { weakTopics } from "@/lib/progress.ts";
import { DEMO, REPO_URL } from "@/lib/site.ts";
import { save } from "@/lib/storage.ts";
import { Icon } from "./Icon.tsx";
import { Mascot } from "./Mascot.tsx";
import { Level, Streak, useProgress } from "./Stats.tsx";
import { ThemeToggle } from "./ThemeToggle.tsx";

type Item = {
  id: string;
  title: string;
  kind: "classic" | "multipart";
  difficulty: string;
  topics: string[];
  reportedAt?: string[];
  parts: string[];
  intro: string;
  starter: string;
};

type ReplayItem = { id: string; blurb: string; kind: "scripted" | "recorded" };

const TOPICS_SHOWN = 14;
const KINDS = [
  { kind: "multipart", title: "Multi-part builds", note: "Each part adds a requirement and opens when the last one passes" },
  { kind: "classic", title: "Pattern drills", note: "One idea each" },
] as const;

/** "Amazon, Google +3" */
const shortList = (names: string[]) => names.slice(0, 2).join(", ") + (names.length > 2 ? ` +${names.length - 2}` : "");

function Select({ label, value, options, onChange, className = "" }: { label: string; value: string; options: [value: string, name: string][]; onChange: (v: string) => void; className?: string }) {
  return (
    <span className={`select ${value ? "on" : ""} ${className}`}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, name]) => (
          <option key={v} value={v}>{name}</option>
        ))}
      </select>
      <Icon name="down" size={15} />
    </span>
  );
}

export function Home({ problems, replays }: { problems: Item[]; replays: ReplayItem[] }) {
  const p = useProgress();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [allTopicsOpen, setAllTopicsOpen] = useState(false);
  useEffect(() => setFilters(readFilters(window.location.search)), []);
  const filter = (change: Partial<Filters>) => {
    const next = { ...filters, ...change };
    setFilters(next);
    window.history.replaceState(window.history.state, "", window.location.pathname + writeFilters(next));
    save(FILTERS_KEY, writeFilters(next), "sessionStorage");
  };

  const partsDone = (x: Item) => Math.min(p?.problems[x.id]?.partsDone ?? 0, x.parts.length);
  const solved = (x: Item) => partsDone(x) >= x.parts.length;
  const weak = p ? weakTopics(p).slice(0, 3).map((w) => w.topic) : [];

  const topics = useMemo(() => {
    const all = Array.from(new Set(problems.flatMap((x) => x.topics)), (name) => {
      const inTopic = problems.filter((x) => x.topics.includes(name));
      return { name, total: inTopic.length, done: inTopic.filter(solved).length, review: weak.includes(name) && !!p?.topics[name]?.hints };
    });
    return all.sort((a, b) => Number(b.review) - Number(a.review) || b.done - a.done || b.total - a.total || a.name.localeCompare(b.name));
  }, [problems, p]);
  const companies = useMemo(() => Array.from(new Set(problems.flatMap((x) => x.reportedAt ?? []))).sort(), [problems]);

  // A problem already under way first, then one from a topic that needed hints, then the first unsolved one.
  const next =
    problems.find((x) => partsDone(x) > 0 && !solved(x)) ??
    problems.find((x) => weak.some((w) => x.topics.includes(w)) && !solved(x)) ??
    problems.find((x) => !solved(x)) ??
    problems[0];
  const at = partsDone(next);
  const newHere = !p?.xp;
  const code = (p?.problems[next.id]?.code ?? next.starter).split("\n").slice(0, 11).join("\n");
  const partName = next.parts[Math.min(at, next.parts.length - 1)].replace(/^Part \d+: /, "");

  const shown = problems.filter((x) => matches(x, filters));
  const filtering = writeFilters(filters) !== "";

  const row = (x: Item) => {
    const done = partsDone(x);
    const replay = replays.find((r) => r.id === x.id);
    return (
      <li key={x.id} className={`problem ${solved(x) ? "solved" : ""}`}>
        <span className={`state ${solved(x) ? "done" : done ? "started" : ""}`}>{solved(x) && <Icon name="check" size={11} />}</span>
        <span className="name">
          <Link href={`/practice/${x.id}`}>{x.title}</Link>
          {solved(x) && <span className="sr-only"> (solved)</span>}
          {x.reportedAt?.length ? <span className="at" title={x.reportedAt.join(", ")}>{shortList(x.reportedAt)}</span> : null}
        </span>
        <span className="topics">{x.topics.map(topicName).join(", ")}</span>
        <span className="parts" role="img" aria-label={`${done} of ${x.parts.length} part${x.parts.length === 1 ? "" : "s"} done`}>
          {x.parts.length > 1 && x.parts.map((_, i) => (
            <span key={i} className={i < done ? "on" : ""} />
          ))}
        </span>
        <span className="difficulty">{x.difficulty}</span>
        {replay ? (
          <Link href={`/practice/${x.id}?replay=1`} className="replay-link" title={replay.blurb} aria-label={`Watch a replay of ${x.title}`}>
            <Icon name="play" size={13} />
            <span>Replay</span>
          </Link>
        ) : (
          <span className="replay-link" />
        )}
      </li>
    );
  };

  return (
    <div className="home">
      <aside className="side">
        <div className="side-head">
          <span className="brand"><Mascot size={30} />Whiteboard</span>
          <ThemeToggle />
        </div>
        <Streak p={p} />
        <Level p={p} />
        <nav className="topic-list" aria-label="Topics">
          <h2>Topics</h2>
          <ul>
            {(allTopicsOpen ? topics : topics.slice(0, TOPICS_SHOWN)).map((t) => (
              <li key={t.name}>
                <button aria-pressed={filters.topic === t.name} className={t.done ? "used" : ""} onClick={() => filter({ topic: filters.topic === t.name ? "" : t.name })}>
                  <span>{topicName(t.name)}</span>
                  {t.review && <span className="review" title="You used more hints here">review</span>}
                  <span className="count" aria-label={`${t.done} of ${t.total} solved`}>{t.done}/{t.total}</span>
                </button>
              </li>
            ))}
          </ul>
          {topics.length > TOPICS_SHOWN && (
            <button className="more" aria-expanded={allTopicsOpen} onClick={() => setAllTopicsOpen(!allTopicsOpen)}>
              {allTopicsOpen ? "Show fewer" : `Show all ${topics.length}`}
            </button>
          )}
        </nav>
      </aside>

      <main>
        <section className={`resume ${p ? "" : "pending"}`}>
          <div>
            {newHere ? (
              <>
                <h1>Practice coding interviews with a coach that teaches</h1>
                <p>Solve interview-style problems in Python, right in your browser. Get stuck and the coach nudges you toward the idea, never the answer.</p>
              </>
            ) : (
              <>
                <p className="muted">{solved(next) ? "You've solved everything here" : at ? `You left off at part ${at + 1} of ${next.parts.length}` : "Up next"}</p>
                <h1>{next.title}</h1>
                <p>{at && !solved(next) ? `Next part: ${partName}.` : next.intro}</p>
              </>
            )}
            <div className="actions">
              <Link href={`/practice/${next.id}`} className="btn primary large">
                {newHere ? `Start: ${next.title}` : solved(next) ? "Practice it again" : at ? "Keep going" : "Start"}
              </Link>
              {newHere && replays.length > 0 && (
                <Link href={`/practice/${replays[0].id}?replay=1`} className="btn ghost large"><Icon name="play" size={15} />Watch the coach</Link>
              )}
            </div>
          </div>
          <pre className="peek" aria-hidden="true">
            {highlight(code).map((t, i) => (t.kind ? <span key={i} className={t.kind}>{t.text}</span> : t.text))}
          </pre>
        </section>

        <div className="filters" role="search">
          <label className="searchbox">
            <Icon name="search" size={17} />
            <input type="search" aria-label="Search problems" placeholder="Search" value={filters.q} onChange={(e) => filter({ q: e.target.value })} />
          </label>
          <Select className="narrow-only" label="Topic" value={filters.topic} onChange={(topic) => filter({ topic })} options={[["", "Any topic"], ...topics.map((t): [string, string] => [t.name, t.review ? `${topicName(t.name)} (review)` : topicName(t.name)])]} />
          <Select label="Kind" value={filters.kind} onChange={(kind) => filter({ kind })} options={[["", "Any kind"], ...KINDS.map((k): [string, string] => [k.kind, k.title])]} />
          <Select label="Difficulty" value={filters.level} onChange={(level) => filter({ level })} options={[["", "Any difficulty"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]]} />
          {companies.length > 0 && (
            <Select label="Company" value={filters.company} onChange={(company) => filter({ company })} options={[["", "Any company"], ...companies.map((c): [string, string] => [c, c])]} />
          )}
          <span className="found" role="status">
            {filtering && `${shown.length} of ${problems.length}`}
          </span>
          {filtering && <button className="btn ghost small" onClick={() => filter(NO_FILTERS)}>Clear</button>}
        </div>

        {KINDS.map(({ kind, title, note }) => {
          const list = shown.filter((x) => x.kind === kind);
          return list.length ? (
            <section key={kind} className="group">
              <h2>{title}</h2>
              <p className="muted small">{note}</p>
              <ul className="problems">{list.map(row)}</ul>
            </section>
          ) : null;
        })}
        {!shown.length && <p className="muted empty">Nothing matches. Try fewer filters.</p>}
        {DEMO && (
          <p className="demo-note" role="note">
            <strong>Demo:</strong> hints here are the ones written ahead. Run it locally with Claude Code and the coach reads your code to write live
            hints. <a href={REPO_URL}>How it works</a>
          </p>
        )}
      </main>
    </div>
  );
}
