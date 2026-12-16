import { PROBLEMS } from "@/lib/problems/index.ts";
import { Home } from "@/components/Home.tsx";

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
  return <Home problems={list} />;
}
