import type { Problem } from "../types.ts";

const CLOCK = `class FakeClock:
    def __init__(self):
        self.t = 0
    def __call__(self):
        return self.t
`;

export const problem: Problem = {
  id: "recent-cache",
  title: "Recently Used Cache",
  kind: "multipart",
  difficulty: "medium",
  topics: ["design", "hashing", "linked lists"],
  inspiredBy: "Cache design is often reported in OpenAI coding rounds (public interview write-ups).",
  intro:
    "Build an in-memory cache for a model-serving gateway. Each part adds a requirement; the next part opens once the current tests pass.",
  starter: `class RecentCache:
    def __init__(self, capacity: int):
        pass

    def get(self, key):
        pass

    def put(self, key, value):
        pass
`,
  parts: [
    {
      title: "Part 1: evict the least recently used",
      prompt:
        "RecentCache(capacity) holds at most capacity keys. get(key) returns the value or -1. put(key, value) inserts or updates. When a put would go over capacity, remove the key that was used least recently. Both get and put count as a use. Both should be O(1).",
      tests: [
        { name: "evicts the oldest", code: 'c = RecentCache(2)\nc.put("a", 1)\nc.put("b", 2)\nassert c.get("a") == 1\nc.put("c", 3)\nassert c.get("b") == -1\nassert c.get("c") == 3\nassert c.get("a") == 1' },
        { name: "update counts as a use", code: 'c = RecentCache(2)\nc.put("a", 1)\nc.put("b", 2)\nc.put("a", 10)\nc.put("c", 3)\nassert c.get("a") == 10\nassert c.get("b") == -1' },
        { name: "capacity of one", code: "c = RecentCache(1)\nc.put(1, 1)\nc.put(2, 2)\nassert c.get(1) == -1\nassert c.get(2) == 2" },
        { name: "missing key", code: 'assert RecentCache(3).get("nope") == -1' },
        { name: "200,000 operations", code: "c = RecentCache(1000)\nfor i in range(100000):\n    c.put(i, i)\n    c.get(i - 500)\nassert c.get(99999) == 99999\nassert c.get(0) == -1" },
      ],
      hints: [
        "What two things does every operation need to do fast: find a key, and what else?",
        "You need O(1) lookup plus O(1) 'move to most recent' and 'drop the oldest'. A dict plus a doubly linked list does it; Python's OrderedDict is exactly that pair.",
        "Store entries in an OrderedDict. On get, if present, move_to_end and return. On put, set the value and move_to_end; then if len > capacity, popitem(last=False).",
        "Check that get moves the key to the most recent end, and that an update to an existing key doesn't trigger an eviction by itself.",
      ],
    },
    {
      title: "Part 2: expiring entries",
      prompt:
        "Add time-to-live. The constructor becomes RecentCache(capacity, clock=None), where clock() returns the current time in seconds (use time.monotonic when clock is None). put(key, value, ttl=None) stores an entry that expires once clock() >= put time + ttl. An expired key behaves as missing: get returns -1 and drops it. Entries with ttl=None never expire. Part 1 behavior must still work.",
      tests: [
        { name: "expires on time", code: CLOCK + 'clock = FakeClock()\nc = RecentCache(2, clock=clock)\nc.put("a", 1, ttl=5)\nclock.t = 4\nassert c.get("a") == 1\nclock.t = 5\nassert c.get("a") == -1' },
        { name: "no ttl never expires", code: CLOCK + 'clock = FakeClock()\nc = RecentCache(2, clock=clock)\nc.put("a", 1)\nclock.t = 10**9\nassert c.get("a") == 1' },
        { name: "re-put resets the ttl", code: CLOCK + 'clock = FakeClock()\nc = RecentCache(2, clock=clock)\nc.put("a", 1, ttl=5)\nclock.t = 4\nc.put("a", 2, ttl=5)\nclock.t = 8\nassert c.get("a") == 2' },
        { name: "expired key is gone", code: CLOCK + 'clock = FakeClock()\nc = RecentCache(2, clock=clock)\nc.put("a", 1, ttl=1)\nclock.t = 1\nassert c.get("a") == -1\nc.put("b", 2)\nc.put("d", 4)\nassert c.get("b") == 2\nassert c.get("d") == 4' },
      ],
      hints: [
        "Where would you record when each entry stops being valid, and when would you check it?",
        "Store an expiry time next to each value (None for no ttl) and check it lazily when the key is read.",
        "In put, save (value, None if ttl is None else clock() + ttl). In get, if the entry exists and its expiry is not None and clock() >= expiry, delete it and return -1.",
        "Use >= for the expiry check, and take the time from self.clock() in both put and get so the fake clock in the tests controls it.",
      ],
    },
    {
      title: "Part 3: stats for the dashboard",
      prompt:
        'Add stats(), returning a dict with "hits", "misses", "evictions" and "expired". A get that returns a value is a hit; any get that returns -1 is a miss. Evictions count keys removed for capacity; expired counts keys dropped because their ttl passed.',
      tests: [
        { name: "hits and misses", code: 'c = RecentCache(2)\nc.put("a", 1)\nc.get("a")\nc.get("zz")\ns = c.stats()\nassert s["hits"] == 1 and s["misses"] == 1' },
        { name: "evictions", code: "c = RecentCache(1)\nc.put(1, 1)\nc.put(2, 2)\nc.put(3, 3)\nassert c.stats()[\"evictions\"] == 2" },
        { name: "expired counts as a miss", code: CLOCK + 'clock = FakeClock()\nc = RecentCache(2, clock=clock)\nc.put("a", 1, ttl=1)\nclock.t = 2\nc.get("a")\ns = c.stats()\nassert s["expired"] == 1 and s["misses"] == 1 and s["evictions"] == 0' },
      ],
      hints: [
        "Which of your existing code paths correspond to each of the four numbers?",
        "Keep four counters on the instance and bump them at the exact spot where each event happens.",
        "Increment hits on a successful get, misses on every -1 path (missing and expired), expired where you delete a stale entry, and evictions where you pop for capacity. Return them in a new dict.",
        "An expired read is both an expiry and a miss, so bump both on that path; updating an existing key is not an eviction.",
      ],
    },
  ],
};
