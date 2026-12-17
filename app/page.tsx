import { PROBLEMS } from "@/lib/problems/index.ts";
import { Home } from "@/components/Home.tsx";
import { REPLAYS } from "@/lib/replays/index.ts";

export default function Page() {
  const list = PROBLEMS.map((p) => ({
    id: p.id,
    title: p.title,
    kind: p.kind,
    difficulty: p.difficulty,
    topics: p.topics,
    parts: p.parts.length,
    inspiredBy: p.inspiredBy,
  }));
  const replays = REPLAYS.map((r) => ({
    id: r.problemId,
    title: PROBLEMS.find((p) => p.id === r.problemId)?.title ?? r.problemId,
    blurb: r.blurb,
    kind: r.kind,
  }));
  return <Home problems={list} replays={replays} />;
}
