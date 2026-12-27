import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "shared-lead",
  title: "Closest Shared Lead",
  kind: "classic",
  difficulty: "medium",
  topics: ["trees", "hashing"],
  intro:
    "When two people disagree, the question goes to the closest person who leads them both. The company directory only stores who each person reports to.",
  starter: `def shared_lead(reports_to: dict[str, str], a: str, b: str):
    """The closest person at or above both a and b, or None if there isn't one."""
    pass
`,
  parts: [
    {
      title: "Find who decides",
      prompt:
        "Implement shared_lead(reports_to, a, b). reports_to[x] is the lead of x; someone at the top of their part of the company isn't a key. A person counts as their own lead, so if a is above b the answer is a. If a and b are in separate parts of the company, return None. The last test has two reporting lines of 50,000 people.",
      tests: [
        { name: "same team", code: 'org = {"ana": "kim", "bo": "kim", "kim": "lee"}\nassert shared_lead(org, "ana", "bo") == "kim"' },
        { name: "different depths", code: 'org = {"ana": "kim", "kim": "lee", "lee": "sam", "bo": "sam"}\nassert shared_lead(org, "ana", "bo") == "sam"\nassert shared_lead(org, "bo", "ana") == "sam"' },
        { name: "one leads the other", code: 'org = {"ana": "kim", "kim": "lee"}\nassert shared_lead(org, "ana", "lee") == "lee"\nassert shared_lead(org, "kim", "ana") == "kim"' },
        { name: "the same person", code: 'assert shared_lead({"ana": "kim"}, "ana", "ana") == "ana"' },
        { name: "separate companies", code: 'assert shared_lead({"ana": "kim", "bo": "lee"}, "ana", "bo") == None\nassert shared_lead({"ana": "kim", "bo": "lee"}, "ana", "kim") == "kim"' },
        { name: "50,000 levels each", code: 'org = {("L", i): ("L", i + 1) for i in range(49999)}\norg.update({("R", i): ("R", i + 1) for i in range(49999)})\norg[("L", 49999)] = "top"\norg[("R", 49999)] = "top"\nassert shared_lead(org, ("L", 0), ("R", 0)) == "top"' },
      ],
      hints: [
        "If you wrote down everyone above a, how would you spot the answer while walking up from b?",
        "Follow the links upwards from a and remember everyone you pass in a set. The first of b's leads that's in the set is the closest one they share.",
        "Start with a's side only: collect a and everyone above, stopping at the person who reports to nobody. What do you do with that while you climb from b?",
        "Put a itself in the set, and test b itself before moving up, or you'll miss the case where one leads the other. Looking people up in a list makes the long lines too slow.",
      ],
    },
  ],
};
