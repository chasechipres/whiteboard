import { PROBLEMS } from "@/lib/problems/index.ts";
import { Home } from "@/components/Home.tsx";
import { REPLAYS } from "@/lib/replays/index.ts";

export default function Page() {
  const list = PROBLEMS.map(({ id, title, kind, difficulty, topics, reportedAt, intro, starter, parts }) => ({
    id, title, kind, difficulty, topics, reportedAt, intro, starter,
    parts: parts.map((part) => part.title),
  }));
  const T = ["graphs","dynamic programming","heaps","binary search","two pointers","stacks","linked lists","trees","tries","backtracking","concurrency","rate limiting","strings","matrix","design"];
  const C = [["OpenAI"],["Uber"],["Google","Meta"],["Stripe"],undefined,["Amazon"],["Airbnb"],["Databricks"]];
  const N = ["Fleet Rollout Order","Notebook Undo Log","Seat Map Neighbours","Rate Limited Gateway","Longest Quiet Stretch","Median of the Last Hour","Parcel Locker Grid","Shift Swap Suggestions","Token Bucket for Many Tenants","Nearest Charging Stops","Spreadsheet With Formulas"];
  for (let i = 0; i < 33; i++) list.push({ ...list[i % 7], id: `x${i}`, title: N[i % 11] + (i > 10 ? ` ${Math.floor(i / 11) + 1}` : ""), kind: i % 3 ? "classic" : "multipart", difficulty: ["easy","medium","hard"][i % 3] as "easy", topics: [T[i % 15], T[(i * 4 + 1) % 15]], reportedAt: C[i % 8], parts: i % 3 ? ["a"] : ["a","b","c","d"].slice(0, 3 + (i % 2)) });
  const replays = REPLAYS.map((r) => ({ id: r.problemId, blurb: r.blurb, kind: r.kind }));
  return <Home problems={list} replays={replays} />;
}
