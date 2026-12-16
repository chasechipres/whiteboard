import type { Problem } from "../types.ts";

const CLOCK = `class FakeClock:
    def __init__(self):
        self.t = 0
    def __call__(self):
        return self.t
`;

export const problem: Problem = {
  id: "work-queue",
  title: "Fault-Tolerant Work Queue",
  kind: "multipart",
  difficulty: "hard",
  topics: ["design", "queues"],
  inspiredBy: "A fault-tolerant work queue is a reported OpenAI multi-part coding question (public interview write-ups).",
  intro:
    "Build the queue that hands evaluation jobs to workers. Workers can crash, so jobs must not get lost.",
  starter: `class WorkQueue:
    def __init__(self):
        pass

    def submit(self, job_id: str) -> None:
        pass

    def take(self):
        pass

    def complete(self, job_id: str) -> bool:
        pass

    def pending_count(self) -> int:
        pass
`,
  parts: [
    {
      title: "Part 1: first in, first out",
      prompt:
        "submit(job_id) adds a job. take() returns the oldest waiting job id and marks it in progress, or None if nothing is waiting. complete(job_id) returns True if that job was in progress (and finishes it), otherwise False. pending_count() is the number of waiting jobs (not in progress).",
      tests: [
        { name: "fifo order", code: 'q = WorkQueue()\nq.submit("a")\nq.submit("b")\nassert q.take() == "a"\nassert q.take() == "b"\nassert q.take() is None' },
        { name: "complete", code: 'q = WorkQueue()\nq.submit("a")\nj = q.take()\nassert q.complete(j) is True\nassert q.complete(j) is False\nassert q.complete("ghost") is False' },
        { name: "pending count", code: 'q = WorkQueue()\nq.submit("a")\nq.submit("b")\nq.take()\nassert q.pending_count() == 1' },
      ],
      hints: [
        "What structure gives you 'oldest first' cheaply, and how will you remember what's in progress?",
        "A deque for waiting jobs and a set or dict for jobs in progress.",
        "submit appends to the deque. take pops from the left (None if empty) and records the job as in progress. complete removes it from in progress and returns whether it was there.",
        "list.pop(0) is O(n); use collections.deque.popleft. Make sure complete returns False for a job that already finished.",
      ],
    },
    {
      title: "Part 2: leases",
      prompt:
        "The constructor becomes WorkQueue(lease_seconds=30, clock=None), with clock() returning seconds (time.monotonic when None). A taken job is leased until take time + lease_seconds. Once clock() reaches that time without complete, the job goes back to the front of the waiting line, and complete for it returns False. Check expiry lazily inside take() and pending_count().",
      tests: [
        { name: "expired job comes back first", code: CLOCK + 'clock = FakeClock()\nq = WorkQueue(lease_seconds=10, clock=clock)\nq.submit("a")\nq.submit("b")\nassert q.take() == "a"\nclock.t = 10\nassert q.take() == "a"' },
        { name: "complete in time", code: CLOCK + 'clock = FakeClock()\nq = WorkQueue(lease_seconds=10, clock=clock)\nq.submit("a")\nq.take()\nclock.t = 9\nassert q.complete("a") is True\nclock.t = 50\nassert q.take() is None' },
        { name: "late complete fails", code: CLOCK + 'clock = FakeClock()\nq = WorkQueue(lease_seconds=10, clock=clock)\nq.submit("a")\nq.take()\nclock.t = 10\nassert q.pending_count() == 1\nassert q.complete("a") is False' },
      ],
      hints: [
        "When a worker goes silent, who notices, and when?",
        "Store each in-progress job's lease deadline and sweep expired leases before you answer take() or pending_count().",
        "Keep in_progress as a dict job -> deadline. Add a _reclaim() that finds jobs with clock() >= deadline, removes them, and appendleft()s them back. Call it at the start of take, pending_count and complete.",
        "If several leases expire together, put them back so the earliest-taken job ends up first: reclaim in deadline order and appendleft in reverse.",
      ],
    },
    {
      title: "Part 3: give up on poison jobs",
      prompt:
        "Add max_attempts=3 to the constructor. Each take() is one attempt. When a lease expires on a job that has used max_attempts attempts, move it to a dead-letter list instead of re-queuing it. dead_letters() returns those job ids in the order they died.",
      tests: [
        { name: "dies after max attempts", code: CLOCK + 'clock = FakeClock()\nq = WorkQueue(lease_seconds=1, max_attempts=2, clock=clock)\nq.submit("bad")\nassert q.take() == "bad"\nclock.t = 1\nassert q.take() == "bad"\nclock.t = 2\nassert q.take() is None\nassert q.dead_letters() == ["bad"]' },
        { name: "good jobs unaffected", code: CLOCK + 'clock = FakeClock()\nq = WorkQueue(lease_seconds=1, max_attempts=1, clock=clock)\nq.submit("ok")\nq.take()\nassert q.complete("ok") is True\nassert q.dead_letters() == []' },
        { name: "defaults still work", code: 'q = WorkQueue()\nq.submit("a")\nassert q.take() == "a"\nassert q.dead_letters() == []' },
      ],
      hints: [
        "What extra fact about each job do you need to decide between retrying and giving up?",
        "Count attempts per job id, and branch at the moment a lease expires.",
        "Increment attempts[job] in take. In _reclaim, if attempts[job] >= max_attempts, append to dead list; otherwise appendleft back to waiting.",
        "Count the attempt when the job is taken, not when it expires, and compare with >= so a job with max_attempts=1 dies after its first expired lease.",
      ],
    },
  ],
};
