class Store:
    def __init__(self):
        self.data = {}
        self.counts = {}
        self.batches = []

    def _put(self, key, value):
        """Sets key to value, or removes it when value is None. Returns the old value."""
        old = self.data.pop(key, None)
        if old is not None:
            self.counts[old] -= 1
        if value is not None:
            self.data[key] = value
            self.counts[value] = self.counts.get(value, 0) + 1
        return old

    def _change(self, key, value):
        old = self._put(key, value)
        if self.batches:
            self.batches[-1].setdefault(key, old)
        return old

    def set(self, key, value):
        self._change(key, value)

    def get(self, key):
        return self.data.get(key)

    def delete(self, key):
        return key in self.data and self._change(key, None) is not None

    def count(self, value):
        return self.counts.get(value, 0)

    def begin(self):
        self.batches.append({})

    def rollback(self):
        if not self.batches:
            return False
        for key, old in self.batches.pop().items():
            self._put(key, old)
        return True

    def commit(self):
        if not self.batches:
            return False
        inner = self.batches.pop()
        if self.batches:
            outer = self.batches[-1]
            for key, old in inner.items():
                outer.setdefault(key, old)
        return True

    def changed(self):
        if not self.batches:
            return []
        return sorted(k for k, old in self.batches[-1].items() if self.data.get(k) != old)
