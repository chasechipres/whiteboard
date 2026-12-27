import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "credit-ledger",
  title: "Credit Ledger",
  kind: "multipart",
  difficulty: "medium",
  topics: ["heaps", "design"],
  intro:
    "A compute platform sells credits that run out on a date. Build the ledger that decides which credits a job uses, gives them back when a job is cancelled, and warns people before credits go to waste.",
  starter: `class Ledger:
    def __init__(self):
        pass

    def grant(self, amount: int, expires: int) -> None:
        """Add credits that can be used at any time before expires."""
        pass

    def balance(self, at: int) -> int:
        pass

    def spend(self, amount: int, at: int) -> bool:
        pass
`,
  parts: [
    {
      title: "Part 1: use the ones that expire first",
      prompt:
        "grant(amount, expires) adds credits that are usable at any time before expires, and gone from expires on. balance(at) is how many are usable at time at. spend(amount, at) uses credits that expire soonest first, across several grants if needed, and returns True; if there aren't enough it returns False and uses nothing. Amounts are at least 1. Across all calls, at never goes backwards.",
      tests: [
        { name: "grant and spend", code: "l = Ledger()\nl.grant(10, 100)\nassert l.spend(4, 0) == True\nassert l.balance(0) == 6" },
        { name: "all or nothing", code: "l = Ledger()\nl.grant(5, 100)\nassert l.spend(6, 0) == False\nassert l.balance(0) == 5\nassert l.spend(5, 0) == True\nassert l.balance(0) == 0" },
        { name: "gone when they expire", code: "l = Ledger()\nl.grant(5, 10)\nl.grant(7, 20)\nassert [l.balance(t) for t in (9, 10, 20)] == [12, 7, 0]\nassert l.spend(1, 20) == False" },
        { name: "soonest first", code: "l = Ledger()\nl.grant(5, 50)\nl.grant(5, 10)\nl.grant(5, 30)\nl.spend(7, 0)\nassert [l.balance(t) for t in (0, 10, 30)] == [8, 8, 5]" },
        { name: "granted after spending", code: "l = Ledger()\nl.grant(3, 50)\nl.spend(2, 1)\nl.grant(4, 20)\nl.spend(4, 2)\nassert [l.balance(t) for t in (2, 20)] == [1, 1]" },
        { name: "30,000 grants", code: "l = Ledger()\nfor i in range(30000):\n    l.grant(2, 10**6 - i)\nused = 0\nfor i in range(30000):\n    used += l.spend(1, i)\nassert used == 30000\nassert l.balance(30000) == 30000" },
      ],
      hints: [
        "Grants arrive in any order. Which one do you need to get at quickly, over and over?",
        "A min-heap ordered by expiry gives you the next grant to use, and the next one to throw away. A running total makes the balance instant.",
        "Write the step that throws away expired grants, and call it first in balance and spend. After that, what single comparison tells you whether a spend can succeed?",
        "Check the total before you take anything, so a failed spend changes nothing. When you use part of a grant, keep the rest of it at the top.",
      ],
    },
    {
      title: "Part 2: cancelled jobs",
      prompt:
        "spend gets an optional name: spend(amount, at, job=None). Add refund(job, at): it puts the job's credits back into the grants they came from, with their old expiry dates, and returns how many of them can be used at time at. Credits whose grant has expired by then stay gone. A job can be refunded once; after that, or for an unknown job, refund returns 0. Job names aren't reused, and a failed spend leaves nothing to refund.",
      tests: [
        { name: "all back", code: 'l = Ledger()\nl.grant(10, 100)\nl.spend(4, 0, job="train")\nassert l.refund("train", 5) == 4\nassert l.balance(5) == 10' },
        { name: "back to their own dates", code: 'l = Ledger()\nl.grant(5, 10)\nl.grant(5, 30)\nl.spend(7, 0, job="a")\nassert l.refund("a", 1) == 7\nassert [l.balance(t) for t in (1, 10, 30)] == [10, 5, 0]' },
        { name: "some already expired", code: 'l = Ledger()\nl.grant(5, 10)\nl.grant(5, 30)\nl.spend(7, 0, job="a")\nassert l.refund("a", 10) == 2\nassert l.balance(10) == 5' },
        { name: "only once", code: 'l = Ledger()\nl.grant(5, 10)\nl.spend(3, 0, job="a")\nassert l.refund("a", 0) == 3\nassert l.refund("a", 0) == 0\nassert l.refund("b", 0) == 0\nassert l.balance(0) == 5' },
        { name: "failed spend", code: 'l = Ledger()\nl.grant(5, 10)\nassert l.spend(9, 0, job="a") == False\nassert l.refund("a", 0) == 0' },
        { name: "refunded credits go first again", code: 'l = Ledger()\nl.grant(5, 10)\nl.grant(5, 30)\nl.spend(5, 0, job="a")\nl.refund("a", 1)\nl.spend(5, 2)\nassert l.balance(10) == 5' },
      ],
      hints: [
        "By the time a job is cancelled, how will you know which grants its credits came from?",
        "While spending, write down for each job how much was taken from each expiry date. A refund replays that list the other way.",
        "Have spend build that list as it goes, and store it under the job's name only if the spend goes through. What does refund do with one entry of it?",
        "Putting credits back works like a new grant with the old expiry. Skip the entries that have expired, and remove the job's list so it can't be refunded twice.",
      ],
    },
    {
      title: "Part 3: warn before they're wasted",
      prompt:
        "Add at_risk(at, within): a list of (expires, amount) for usable credits that expire at or before at + within, soonest first, with one entry per expiry date. Like the other calls it never goes back in time, and it changes nothing. It should take time in proportion to the grants it reports, give or take a log factor, not to all of them: the last test asks 5,000 times with 50,000 grants.",
      tests: [
        { name: "soonest first", code: "l = Ledger()\nl.grant(5, 30)\nl.grant(2, 10)\nl.grant(9, 99)\nassert l.at_risk(0, 30) == [(10, 2), (30, 5)]" },
        { name: "same date together", code: "l = Ledger()\nl.grant(5, 30)\nl.grant(2, 30)\nassert l.at_risk(0, 50) == [(30, 7)]" },
        { name: "used and expired don't count", code: "l = Ledger()\nl.grant(5, 10)\nl.grant(5, 20)\nl.grant(5, 30)\nl.spend(6, 0)\nassert l.at_risk(0, 100) == [(20, 4), (30, 5)]\nassert l.at_risk(20, 100) == [(30, 5)]\nassert l.at_risk(20, 5) == []" },
        { name: "after a refund", code: 'l = Ledger()\nl.grant(5, 10)\nl.spend(5, 0, job="a")\nassert l.at_risk(0, 100) == []\nl.refund("a", 1)\nassert l.at_risk(1, 100) == [(10, 5)]' },
        { name: "asking changes nothing", code: "l = Ledger()\nl.grant(5, 10)\nl.grant(5, 20)\nl.at_risk(0, 50)\nl.at_risk(0, 50)\nassert l.balance(0) == 10\nassert l.spend(10, 0) == True" },
        { name: "5,000 questions, 50,000 grants", code: "l = Ledger()\nfor i in range(50000):\n    l.grant(1, 10**6 - i)\nfound = 0\nfor i in range(5000):\n    found += len(l.at_risk(i, 950010 - i))\nassert found == 50000" },
      ],
      hints: [
        "Your grants are in a heap. Can you read the ten that expire soonest straight off it?",
        "A heap only promises that the top is the smallest. Take grants off while they're soon enough to report, then put them back.",
        "Try it with just the top: when should you stop taking grants off? Then decide how two grants with the same date become one entry.",
        "Everything you take off has to go back, including grants you merged into one entry. Merging them for good is fine, since only the date and the amount matter.",
      ],
    },
  ],
};
