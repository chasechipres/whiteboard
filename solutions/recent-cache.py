import time
from collections import OrderedDict


class RecentCache:
    def __init__(self, capacity, clock=None):
        self.capacity = capacity
        self.clock = clock or time.monotonic
        self.data = OrderedDict()
        self.counts = {"hits": 0, "misses": 0, "evictions": 0, "expired": 0}

    def get(self, key):
        if key not in self.data:
            self.counts["misses"] += 1
            return -1
        value, expires = self.data[key]
        if expires is not None and self.clock() >= expires:
            del self.data[key]
            self.counts["expired"] += 1
            self.counts["misses"] += 1
            return -1
        self.data.move_to_end(key)
        self.counts["hits"] += 1
        return value

    def put(self, key, value, ttl=None):
        expires = None if ttl is None else self.clock() + ttl
        self.data[key] = (value, expires)
        self.data.move_to_end(key)
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)
            self.counts["evictions"] += 1

    def stats(self):
        return dict(self.counts)
