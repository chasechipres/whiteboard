import type { Problem } from "../types.ts";

const SITE = `class Site:
    def __init__(self, pages, fails=None):
        self.pages, self.fails, self.calls = pages, dict(fails or {}), []
    def fetch(self, url):
        self.calls.append(url)
        if self.fails.get(url, 0) > 0:
            self.fails[url] -= 1
            raise OSError("no answer")
        return self.pages.get(url, [])
`;

export const problem: Problem = {
  id: "site-crawler",
  title: "Site Crawler",
  kind: "multipart",
  difficulty: "hard",
  topics: ["graphs", "bfs/dfs", "heaps", "design"],
  intro:
    "Build the crawler that a search team points at one site. It has to stay on that site, put up with pages that don't answer, and then help plan how many workers a full crawl needs.",
  starter: `class Crawler:
    def __init__(self, fetch):
        """fetch(url) returns the list of links on that page."""
        pass

    def crawl(self, start: str) -> list[str]:
        pass
`,
  parts: [
    {
      title: "Part 1: one site, each page once",
      prompt:
        'crawl(start) returns a sorted list of every page you can reach from start, start included, without leaving its host. Addresses look like "http://shop.example/a/b": the host is what stands between "//" and the next "/". Anything from "#" on only points to a spot on the page, so drop it. Otherwise addresses are the same page only if they\'re identical. Call fetch at most once per page, and never for another host.',
      tests: [
        { name: "follows links", code: SITE + 's = Site({"http://a.example/": ["http://a.example/x"], "http://a.example/x": ["http://a.example/y"]})\nassert Crawler(s.fetch).crawl("http://a.example/") == ["http://a.example/", "http://a.example/x", "http://a.example/y"]' },
        { name: "stays on the host", code: SITE + 's = Site({"http://a.example/": ["http://b.example/", "http://a.example.org/", "http://sub.a.example/"]})\nassert Crawler(s.fetch).crawl("http://a.example/") == ["http://a.example/"]\nassert s.calls == ["http://a.example/"]' },
        { name: "pages that link in a circle", code: SITE + 's = Site({"http://a.example/": ["http://a.example/x"], "http://a.example/x": ["http://a.example/", "http://a.example/x"]})\nassert Crawler(s.fetch).crawl("http://a.example/") == ["http://a.example/", "http://a.example/x"]\nassert len(s.calls) == 2' },
        { name: "spots on a page", code: SITE + 's = Site({"http://a.example/": ["http://a.example/x#top", "http://a.example/x#end", "http://a.example/#a"]})\nassert Crawler(s.fetch).crawl("http://a.example/#start") == ["http://a.example/", "http://a.example/x"]\nassert sorted(s.calls) == ["http://a.example/", "http://a.example/x"]' },
        { name: "host without a slash", code: SITE + 's = Site({"http://a.example": ["http://a.example/x"]})\nassert Crawler(s.fetch).crawl("http://a.example") == ["http://a.example", "http://a.example/x"]' },
        { name: "a line of 5,000 pages", code: SITE + 's = Site({f"http://a.example/{i}": [f"http://a.example/{i + 1}"] for i in range(4999)})\nassert len(Crawler(s.fetch).crawl("http://a.example/0")) == 5000' },
      ],
      hints: [
        "What has to be true of a link before you spend a fetch on it?",
        "Pages and links are a graph. Any search works, as long as you keep a set of pages already found.",
        "Write two small helpers first: one that tidies an address, and one that gives its host. Where in the search does each belong?",
        "Compare whole hosts instead of testing how the address starts, or a.example lets in a.example.org. Mark a page as found when you queue it, and use a queue rather than recursion.",
      ],
    },
    {
      title: "Part 2: pages that don't answer",
      prompt:
        "fetch can now raise OSError. The constructor becomes Crawler(fetch, tries=1): call fetch for a page up to tries times before giving up on it. crawl still returns only the pages that answered. Add failed(): a sorted list of the pages given up on in the most recent crawl. One bad page must not stop the rest, and an answer means no more tries.",
      tests: [
        { name: "a page that never answers", code: SITE + 's = Site({"http://a.example/": ["http://a.example/x", "http://a.example/y"]}, {"http://a.example/x": 99})\nc = Crawler(s.fetch)\nassert c.crawl("http://a.example/") == ["http://a.example/", "http://a.example/y"]\nassert c.failed() == ["http://a.example/x"]' },
        { name: "second try works", code: SITE + 's = Site({"http://a.example/": ["http://a.example/x"], "http://a.example/x": ["http://a.example/y"]}, {"http://a.example/x": 1})\nc = Crawler(s.fetch, tries=2)\nassert c.crawl("http://a.example/") == ["http://a.example/", "http://a.example/x", "http://a.example/y"]\nassert c.failed() == []\nassert s.calls.count("http://a.example/x") == 2' },
        { name: "no more tries than allowed", code: SITE + 's = Site({"http://a.example/": ["http://a.example/x", "http://a.example/x"]}, {"http://a.example/x": 99})\nc = Crawler(s.fetch, tries=3)\nc.crawl("http://a.example/")\nassert s.calls.count("http://a.example/x") == 3\nassert s.calls.count("http://a.example/") == 1' },
        { name: "the start page is down", code: SITE + 's = Site({}, {"http://a.example/": 99})\nc = Crawler(s.fetch, tries=2)\nassert c.crawl("http://a.example/") == []\nassert c.failed() == ["http://a.example/"]' },
        { name: "each crawl starts fresh", code: SITE + 's = Site({"http://a.example/": []}, {"http://a.example/": 1})\nc = Crawler(s.fetch)\nassert c.crawl("http://a.example/") == []\nassert c.crawl("http://a.example/") == ["http://a.example/"]\nassert c.failed() == []' },
      ],
      hints: [
        "Finding a page and getting an answer from it are now two different things. Which one does your result list hold?",
        "Put the retries in one place, around the call to fetch, and let the rest of the crawl see only links or a failure.",
        "Write a helper that tries one page as often as allowed and tells you whether it worked. What should the crawl do with each outcome?",
        "A page with no links and a page that failed must look different, so don't return an empty list for both. Reset the failures when a new crawl starts.",
      ],
    },
    {
      title: "Part 3: how many workers?",
      prompt:
        "Real crawlers fetch many pages at once. Add finish_time(start, workers, seconds): how long a crawl would take, where seconds(url) says how long a fetch of that page takes, whole seconds and at least 1. Found pages wait in one line. At any moment, first add the links of every fetch that has just finished, going through those fetches in the order they started and through each page's links in order. Then each free worker takes the next page in line. Every fetch answers in this part. Your code doesn't run anything at once: it works out what would happen.",
      tests: [
        { name: "one worker", code: SITE + 's = Site({"http://a.example/": ["http://a.example/x", "http://a.example/y"]})\nassert Crawler(s.fetch).finish_time("http://a.example/", 1, lambda u: 5) == 15' },
        { name: "two workers", code: SITE + 's = Site({"http://a.example/": ["http://a.example/x", "http://a.example/y"]})\nassert Crawler(s.fetch).finish_time("http://a.example/", 2, lambda u: 5) == 10' },
        { name: "links appear when a fetch ends", code: SITE + 's = Site({"http://a.example/0": ["http://a.example/1"], "http://a.example/1": ["http://a.example/2"]})\nassert Crawler(s.fetch).finish_time("http://a.example/0", 8, lambda u: 3) == 9' },
        { name: "a slow page holds one worker", code: SITE + 'p = "http://a.example/"\ns = Site({p: [p + "slow", p + "a", p + "b", p + "c"]})\nassert Crawler(s.fetch).finish_time(p, 2, lambda u: 10 if u.endswith("slow") else 2) == 12' },
        { name: "order of the line matters", code: SITE + 'p = "http://a.example/"\ns = Site({p: [p + "a", p + "b"], p + "a": [p + "c"], p + "b": [p + "long"]})\nt = {p: 1, p + "a": 2, p + "b": 2, p + "c": 1, p + "long": 9}\nassert Crawler(s.fetch).finish_time(p, 1, t.get) == 15\nassert Crawler(s.fetch).finish_time(p, 2, t.get) == 12' },
        { name: "started first, added first", code: SITE + 'p = "http://a.example/"\ns = Site({p: [p + "a", p + "b"], p + "a": [p + "c", p + "d"], p + "b": [p + "e", p + "f"]})\nt = {p: 1, p + "a": 4, p + "b": 4, p + "c": 5, p + "d": 1, p + "e": 1, p + "f": 9}\nassert Crawler(s.fetch).finish_time(p, 2, t.get) == 16' },
        { name: "3,000 pages, 50 workers", code: SITE + 'p = "http://a.example/"\ns = Site({p + "0": [p + str(i) for i in range(1, 3000)]})\nassert Crawler(s.fetch).finish_time(p + "0", 50, lambda u: 2) == 122' },
      ],
      hints: [
        "Between one fetch ending and the next one ending, does anything change that you need to look at?",
        "Jump from one finish to the next instead of counting seconds. A min-heap of running fetches, ordered by finish time, tells you where to jump.",
        "Keep a line of waiting pages and a heap of running fetches. Write the step that hands waiting pages to free workers, then decide what happens when the earliest fetch ends.",
        "Several fetches can end at the same moment. Take all of them off the heap and add all their links before any worker picks a new page, and use the starting order to break ties.",
      ],
    },
  ],
};
