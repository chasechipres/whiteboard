import type { Problem } from "../types.ts";

const CLOCK = `class FakeClock:
    def __init__(self):
        self.t = 0
    def __call__(self):
        return self.t
`;

export const problem: Problem = {
  id: "request-limiter",
  title: "Request Limiter",
  kind: "multipart",
  difficulty: "medium",
  topics: ["design", "queues", "sliding window"],
  intro:
    "Build the gatekeeper in front of an API. It lets each client make so many requests in any stretch of time, tells the ones it turns away when to come back, and then has to handle clients who paid for more.",
  starter: `class RequestLimiter:
    def __init__(self, limit: int, window: float, clock):
        """At most limit requests per client in any window seconds. clock() is the time in seconds."""
        pass

    def allow(self, client: str) -> bool:
        pass
`,
  parts: [
    {
      title: "Part 1: count and refuse",
      prompt:
        "allow(client) returns True and counts the request if that client has had fewer than limit requests allowed in the last window seconds; otherwise it returns False. Refused requests don't count. A request allowed at time t stops counting at exactly t + window. Time never goes backwards. Each client is counted separately.",
      tests: [
        { name: "up to the limit", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(2, 10, c)\nassert [r.allow("ana") for _ in range(3)] == [True, True, False]' },
        { name: "clients are separate", code: CLOCK + 'r = RequestLimiter(1, 10, FakeClock())\nassert r.allow("ana") == True\nassert r.allow("bo") == True\nassert r.allow("ana") == False' },
        { name: "free again on time", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(1, 10, c)\nr.allow("ana")\nc.t = 9\nassert r.allow("ana") == False\nc.t = 10\nassert r.allow("ana") == True' },
        { name: "any stretch, not fixed blocks", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(2, 10, c)\nseen = []\nfor t in [8, 9, 11, 17, 18, 19]:\n    c.t = t\n    seen.append(r.allow("ana"))\nassert seen == [True, True, False, False, True, True]' },
        { name: "refusals don't count", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(1, 10, c)\nr.allow("ana")\nfor t in range(1, 10):\n    c.t = t\n    r.allow("ana")\nc.t = 10\nassert r.allow("ana") == True' },
        { name: "100,000 requests", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(20000, 20000, c)\nyes = 0\nfor t in range(100000):\n    c.t = t\n    yes += r.allow("ana")\nassert yes == 100000' },
      ],
      hints: [
        "To answer for one client right now, which of their past requests matter, and which can you forget for good?",
        "Keep each client's allowed times in a queue. The oldest leave from one end as they expire, and new ones join at the other.",
        "Before you count anything, clear out the times that no longer matter. What's true of every other time once the oldest one is still inside the window?",
        "Only record a time when you allow the request. Expire with <= at the old end, so a request from exactly window seconds ago is gone.",
      ],
    },
    {
      title: "Part 2: when to come back",
      prompt:
        "Add wait_time(client): how many seconds until allow(client) would return True if nothing else happens, or 0 if it would right now. Asking doesn't count as a request.",
      tests: [
        { name: "nothing to wait for", code: CLOCK + 'r = RequestLimiter(2, 10, FakeClock())\nassert r.wait_time("ana") == 0\nr.allow("ana")\nassert r.wait_time("ana") == 0' },
        { name: "waits for the oldest", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(2, 10, c)\nr.allow("ana")\nc.t = 3\nr.allow("ana")\nc.t = 4\nassert r.wait_time("ana") == 6' },
        { name: "asking is free", code: CLOCK + 'r = RequestLimiter(1, 10, FakeClock())\nfor _ in range(5):\n    r.wait_time("ana")\nassert r.allow("ana") == True' },
        { name: "coming back works", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(3, 7, c)\nfor t in [1, 2, 5]:\n    c.t = t\n    r.allow("ana")\nassert r.allow("ana") == False\nc.t += r.wait_time("ana")\nassert c.t == 8\nassert r.allow("ana") == True' },
      ],
      hints: [
        "When a client is full, which one event opens the next spot?",
        "The next spot opens when the oldest counted request leaves the window, and you know exactly when that is.",
        "First find out whether there's room now, using the same cleanup allow does. If there isn't, which stored time do you need?",
        "Clear expired times before you look, or you'll report a wait that's negative or already over. The wait is the oldest time plus window, minus now.",
      ],
    },
    {
      title: "Part 3: bigger plans, bigger requests",
      prompt:
        "Add set_limit(client, limit), which gives one client their own limit (at least 1) from now on; requests they already made still count. allow(client, cost=1) now takes a cost: the request goes through only if the costs counted in the window plus this one stay within the limit, and it counts for its whole cost or not at all. wait_time(client) still answers for a request of cost 1.",
      tests: [
        { name: "own limit", code: CLOCK + 'r = RequestLimiter(1, 10, FakeClock())\nr.set_limit("big", 3)\nassert [r.allow("big") for _ in range(4)] == [True, True, True, False]\nassert [r.allow("ana") for _ in range(2)] == [True, False]' },
        { name: "costs add up", code: CLOCK + 'r = RequestLimiter(10, 10, FakeClock())\nassert r.allow("ana", 6) == True\nassert r.allow("ana", 5) == False\nassert r.allow("ana", cost=4) == True\nassert r.allow("ana") == False' },
        { name: "costs expire together", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(10, 10, c)\nr.allow("ana", 6)\nc.t = 5\nr.allow("ana", 4)\nc.t = 10\nassert r.allow("ana", 7) == False\nassert r.allow("ana", 6) == True' },
        { name: "never fits", code: CLOCK + 'r = RequestLimiter(3, 10, FakeClock())\nassert r.allow("ana", 4) == False\nassert r.allow("ana", 3) == True' },
        { name: "limit lowered while busy", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(3, 10, c)\nfor t in [0, 1, 2]:\n    c.t = t\n    r.allow("ana")\nr.set_limit("ana", 1)\nassert r.wait_time("ana") == 10\nc.t = 11\nassert r.allow("ana") == False\nc.t = 12\nassert r.allow("ana") == True' },
        { name: "100,000 costly requests", code: CLOCK + 'c = FakeClock()\nr = RequestLimiter(60000, 20000, c)\nyes = 0\nfor t in range(100000):\n    c.t = t\n    yes += r.allow("ana", 3)\nassert yes == 100000' },
      ],
      hints: [
        "What do you need to store for each past request now, and which number do you compare with the limit?",
        "Store each request's cost next to its time, and keep a running total per client so you never add up the whole window again.",
        "Begin with the cleanup: when an old request leaves the window, what else has to change? Then see where allow needs the total.",
        "After a limit is lowered, one request leaving may not be enough. In wait_time, go through the oldest requests until enough cost has been freed for one more.",
      ],
    },
  ],
};
