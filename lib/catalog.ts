// Finding a problem in the home page's list. The filters live in the address, so coming back from a problem keeps them.
export type CatalogItem = { title: string; kind: string; difficulty: string; topics: string[]; reportedAt?: string[] };
export type Filters = { q: string; topic: string; kind: string; level: string; company: string };

/** Where the last filters are kept, so "All problems" goes back to the same list. */
export const FILTERS_KEY = "whiteboard-filters";
export const NO_FILTERS: Filters = { q: "", topic: "", kind: "", level: "", company: "" };

/** Topics are lower case in the data. The one made of initials reads better in capitals. */
export const topicName = (topic: string) => (topic === "bfs/dfs" ? "BFS/DFS" : topic);

/** Every word typed has to appear in the title, a topic or a company. */
export function matches(item: CatalogItem, f: Filters): boolean {
  if (f.topic && !item.topics.includes(f.topic)) return false;
  if (f.kind && item.kind !== f.kind) return false;
  if (f.level && item.difficulty !== f.level) return false;
  if (f.company && !item.reportedAt?.includes(f.company)) return false;
  const text = [item.title, ...item.topics, ...(item.reportedAt ?? [])].join(" ").toLowerCase();
  return f.q.toLowerCase().split(/\s+/).every((word) => text.includes(word));
}

export function readFilters(search: string): Filters {
  const params = new URLSearchParams(search);
  return Object.fromEntries(Object.keys(NO_FILTERS).map((k) => [k, params.get(k) ?? ""])) as Filters;
}

/** "?topic=graphs", or nothing when no filter is on. */
export function writeFilters(f: Filters): string {
  const on = Object.entries(f).filter(([, v]) => v);
  return on.length ? `?${new URLSearchParams(on)}` : "";
}
