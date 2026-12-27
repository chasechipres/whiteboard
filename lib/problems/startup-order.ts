import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "startup-order",
  title: "Startup Order",
  kind: "classic",
  difficulty: "medium",
  topics: ["graphs", "topological sort"],
  intro:
    "After a power cut, services have to come back one at a time, and each one needs certain others running first. The runbook should list one safe order, and the same order every time.",
  starter: `def startup_order(needs: dict[str, list[str]]) -> list[str]:
    """A safe order to start every service, or [] if there isn't one."""
    pass
`,
  parts: [
    {
      title: "Write the runbook",
      prompt:
        "Implement startup_order(needs). needs[x] lists the services that must be running before x starts. A service that only appears inside a list needs nothing. Whenever several services could start next, start the one that comes first alphabetically. If services wait on each other in a loop, return []. The last test is a chain of 20,000.",
      tests: [
        { name: "simple chain", code: 'assert startup_order({"web": ["api"], "api": ["db"]}) == ["db", "api", "web"]' },
        { name: "alphabetical when free", code: 'assert startup_order({"c": [], "a": ["d"], "b": []}) == ["b", "c", "d", "a"]' },
        { name: "one freed early goes early", code: 'assert startup_order({"b": ["a"], "c": [], "d": ["b"]}) == ["a", "b", "c", "d"]' },
        { name: "two needs", code: 'assert startup_order({"app": ["db", "cache"], "cache": ["net"], "db": ["net"]}) == ["net", "cache", "db", "app"]' },
        { name: "a loop", code: 'assert startup_order({"a": ["b"], "b": ["a"], "c": []}) == []' },
        { name: "needs itself", code: 'assert startup_order({"a": ["a"]}) == []' },
        { name: "nothing to start", code: "assert startup_order({}) == []" },
        { name: "a chain of 20,000", code: 'names = [f"s{i:05d}" for i in range(20000)]\nassert startup_order({names[i]: [names[i + 1]] for i in range(19999)}) == names[::-1]' },
      ],
      hints: [
        "Which services can start right now, and what changes for the others once one of them is up?",
        "This is a topological sort: track how many needs each service is still waiting for, and start those waiting for none.",
        "First build two things from needs: how many each service still waits for, and who is waiting on each service. Which ones are ready at the very start?",
        "A plain queue hands out ready services in the order they became ready, not alphabetically. Use a heap, and return [] if you started fewer services than there are.",
      ],
    },
  ],
};
