import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "noisiest-services",
  title: "Noisiest Services",
  kind: "classic",
  difficulty: "easy",
  topics: ["heaps", "hashing"],
  intro:
    "Every alert in last night's log carries the name of the service that raised it. The on-call lead wants the few services that made the most noise, so they can be fixed first.",
  starter: `def noisiest(alerts: list[str], k: int) -> list[str]:
    """The k services with the most alerts, loudest first."""
    pass
`,
  parts: [
    {
      title: "Rank the noise",
      prompt:
        "Implement noisiest(alerts, k). Services with the same number of alerts go in alphabetical order, including when the tie decides who makes the list. If there are fewer than k services, return them all. The last test has 200,000 alerts from 40,000 services.",
      tests: [
        { name: "top two", code: 'assert noisiest(["api", "db", "api", "auth", "db", "api"], 2) == ["api", "db"]' },
        { name: "ties go alphabetically", code: 'assert noisiest(["web", "api", "db", "db", "web", "api"], 2) == ["api", "db"]' },
        { name: "fewer services than k", code: 'assert noisiest(["db", "api", "db"], 10) == ["db", "api"]' },
        { name: "k is zero", code: 'assert noisiest(["db"], 0) == []' },
        { name: "no alerts", code: "assert noisiest([], 3) == []" },
        { name: "200,000 alerts", code: 'alerts = [f"s{i % 40000:05d}" for i in range(200000)] + ["s39999", "s39999", "s00007"]\nassert noisiest(alerts, 3) == ["s39999", "s00007", "s00000"]' },
      ],
      hints: [
        "What do you need to know about each service before you can rank any of them?",
        "Count with a dictionary, then take the k largest. A heap finds the top k without sorting everything.",
        "Get the counts first, in one pass over the log. Then decide what to compare two services by, so that more alerts win and ties go alphabetically.",
        "Sorting by count from high to low also flips the names if you reverse the whole key. Negate the count and leave the name alone.",
      ],
    },
  ],
};
