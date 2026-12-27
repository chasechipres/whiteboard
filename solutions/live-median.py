import heapq


class LatencyMedian:
    def __init__(self):
        self.low = []  # negated, so the largest is on top
        self.high = []

    def add(self, ms):
        heapq.heappush(self.high, -heapq.heappushpop(self.low, -ms))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):
        if not self.low:
            return None
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (self.high[0] - self.low[0]) / 2
