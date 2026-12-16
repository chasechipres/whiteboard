from bisect import bisect_right

_DELETED = object()


class ConfigStore:
    def __init__(self):
        self.times = {}
        self.values = {}

    def set(self, key, value, at):
        self.times.setdefault(key, []).append(at)
        self.values.setdefault(key, []).append(value)

    def delete(self, key, at):
        self.set(key, _DELETED, at)

    def get(self, key, at=None):
        if key not in self.times:
            return None
        if at is None:
            value = self.values[key][-1]
        else:
            i = bisect_right(self.times[key], at)
            if i == 0:
                return None
            value = self.values[key][i - 1]
        return None if value is _DELETED else value

    def keys(self, at=None):
        return sorted(k for k in self.times if self.get(k, at) is not None)
