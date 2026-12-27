import type { Problem } from "../types.ts";

const COUNTED = `def counted(values, reads, i):
    for v in values:
        reads[i] += 1
        yield v
`;

export const problem: Problem = {
  id: "merge-shard-feeds",
  title: "Merge Shard Feeds",
  kind: "classic",
  difficulty: "medium",
  topics: ["heaps"],
  intro:
    "Every database shard streams its events in time order. A dashboard shows the earliest events across all shards. The feeds never have to end, so the dashboard can't load them first and sort later.",
  starter: `def first_events(feeds: list, n: int) -> list[int]:
    """The n earliest timestamps across all feeds, in order."""
    pass
`,
  parts: [
    {
      title: "Read only what you need",
      prompt:
        "Implement first_events(feeds, n). Each feed is an iterator you read with next(); it gives timestamps that never go down, and may run forever. Return the n earliest timestamps in order, or all of them if the feeds hold fewer. Never read more than one event ahead of what you've returned from a feed. Write the merge yourself rather than calling heapq.merge.",
      tests: [
        { name: "two feeds", code: "assert first_events([iter([1, 4, 9]), iter([2, 3, 10])], 4) == [1, 2, 3, 4]" },
        { name: "feeds run out", code: "assert first_events([iter([5]), iter([]), iter([1, 7])], 10) == [1, 5, 7]" },
        { name: "same timestamp twice", code: "assert first_events([iter([2, 2]), iter([2])], 3) == [2, 2, 2]" },
        { name: "endless feeds", code: "from itertools import count\nassert first_events([count(0, 3), count(1, 3), count(2, 3)], 6) == [0, 1, 2, 3, 4, 5]" },
        { name: "nothing to read", code: "assert first_events([], 3) == []\nassert first_events([iter([1])], 0) == []" },
        { name: "doesn't read ahead", code: COUNTED + "reads = [0, 0]\nfeeds = [counted([1, 2, 3, 4, 5], reads, 0), counted([100, 200], reads, 1)]\nassert first_events(feeds, 3) == [1, 2, 3]\nassert reads[0] <= 4 and reads[1] <= 1" },
        { name: "2,000 feeds", code: "from itertools import count\nassert first_events([count(i, 2000) for i in range(2000)], 50000) == list(range(50000))" },
      ],
      hints: [
        "At any moment, which events are the only ones that could come next?",
        "Only the front event of each feed can be next. A min-heap holding one event per feed hands you the earliest.",
        "Fill the heap with the first event of each feed, and remember which feed each came from. After you take one out, what has to go back in?",
        "next(feed) raises StopIteration when a feed is finished, so give it a default or catch it. Put the feed's number in the heap entry too: iterators can't be compared when timestamps tie.",
      ],
    },
  ],
};
