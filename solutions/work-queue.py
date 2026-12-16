import time
from collections import deque


class WorkQueue:
    def __init__(self, lease_seconds=30, max_attempts=3, clock=None):
        self.lease = lease_seconds
        self.max_attempts = max_attempts
        self.clock = clock or time.monotonic
        self.waiting = deque()
        self.in_progress = {}
        self.attempts = {}
        self.dead = []

    def _reclaim(self):
        now = self.clock()
        expired = sorted(
            (deadline, job) for job, deadline in self.in_progress.items() if now >= deadline
        )
        requeue = []
        for _, job in expired:
            del self.in_progress[job]
            if self.attempts[job] >= self.max_attempts:
                self.dead.append(job)
            else:
                requeue.append(job)
        for job in reversed(requeue):
            self.waiting.appendleft(job)

    def submit(self, job_id):
        self.waiting.append(job_id)

    def take(self):
        self._reclaim()
        if not self.waiting:
            return None
        job = self.waiting.popleft()
        self.attempts[job] = self.attempts.get(job, 0) + 1
        self.in_progress[job] = self.clock() + self.lease
        return job

    def complete(self, job_id):
        self._reclaim()
        if job_id in self.in_progress:
            del self.in_progress[job_id]
            return True
        return False

    def pending_count(self):
        self._reclaim()
        return len(self.waiting)

    def dead_letters(self):
        return list(self.dead)
