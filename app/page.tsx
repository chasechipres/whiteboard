import { PROBLEMS } from "@/lib/problems/index.ts";
import { Home } from "@/components/Home.tsx";
import { REPLAYS } from "@/lib/replays/index.ts";

export default function Page() {
  const list = PROBLEMS.map(({ id, title, kind, difficulty, topics, reportedAt, intro, starter, parts }) => ({
    id, title, kind, difficulty, topics, reportedAt, intro, starter,
    parts: parts.map((part) => part.title),
  }));
  const replays = REPLAYS.map((r) => ({ id: r.problemId, blurb: r.blurb, kind: r.kind }));
  return <Home problems={list} replays={replays} />;
}
