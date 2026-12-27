import heapq


class Ledger:
    def __init__(self):
        self.grants = []  # [expires, amount], soonest on top
        self.total = 0
        self.jobs = {}

    def _expire(self, at):
        while self.grants and self.grants[0][0] <= at:
            self.total -= heapq.heappop(self.grants)[1]

    def grant(self, amount, expires):
        heapq.heappush(self.grants, [expires, amount])
        self.total += amount

    def balance(self, at):
        self._expire(at)
        return self.total

    def spend(self, amount, at, job=None):
        self._expire(at)
        if amount > self.total:
            return False
        self.total -= amount
        taken = []
        while amount:
            soonest = self.grants[0]
            used = min(amount, soonest[1])
            taken.append((soonest[0], used))
            amount -= used
            soonest[1] -= used
            if soonest[1] == 0:
                heapq.heappop(self.grants)
        if job is not None:
            self.jobs[job] = taken
        return True

    def refund(self, job, at):
        self._expire(at)
        back = 0
        for expires, amount in self.jobs.pop(job, []):
            if expires > at:
                self.grant(amount, expires)
                back += amount
        return back

    def at_risk(self, at, within):
        self._expire(at)
        risky = []
        while self.grants and self.grants[0][0] <= at + within:
            expires, amount = heapq.heappop(self.grants)
            if risky and risky[-1][0] == expires:
                risky[-1][1] += amount
            else:
                risky.append([expires, amount])
        for entry in risky:
            heapq.heappush(self.grants, list(entry))
        return [tuple(entry) for entry in risky]
