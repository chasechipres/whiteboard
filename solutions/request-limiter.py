from collections import deque


class RequestLimiter:
    def __init__(self, limit, window, clock):
        self.limit = limit
        self.window = window
        self.clock = clock
        self.limits = {}
        self.recent = {}
        self.used = {}

    def _clean(self, client):
        now = self.clock()
        recent = self.recent.setdefault(client, deque())
        self.used.setdefault(client, 0)
        while recent and recent[0][0] + self.window <= now:
            self.used[client] -= recent.popleft()[1]
        return now, recent

    def set_limit(self, client, limit):
        self.limits[client] = limit

    def allow(self, client, cost=1):
        now, recent = self._clean(client)
        if self.used[client] + cost > self.limits.get(client, self.limit):
            return False
        recent.append((now, cost))
        self.used[client] += cost
        return True

    def wait_time(self, client):
        now, recent = self._clean(client)
        too_much = self.used[client] + 1 - self.limits.get(client, self.limit)
        if too_much <= 0:
            return 0
        for when, cost in recent:
            too_much -= cost
            if too_much <= 0:
                return when + self.window - now
