class ShardReader:
    def __init__(self, shards, state=None):
        self.shards = shards
        self.shard = state["shard"] if state else 0
        self.at = state["at"] if state else 0

    def __iter__(self):
        return self

    def __next__(self):
        while self.shard < len(self.shards) and self.at >= len(self.shards[self.shard]):
            self.shard += 1
            self.at = 0
        if self.shard >= len(self.shards):
            raise StopIteration
        example = self.shards[self.shard][self.at]
        self.at += 1
        return example

    def state(self):
        return {"shard": self.shard, "at": self.at}

    def skip(self, n):
        left = n
        while left and self.shard < len(self.shards):
            step = min(left, len(self.shards[self.shard]) - self.at)
            self.at += step
            left -= step
            if left:
                self.shard += 1
                self.at = 0
        return n - left
