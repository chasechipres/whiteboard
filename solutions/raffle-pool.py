import random


class RafflePool:
    def __init__(self):
        self.names = []
        self.where = {}

    def join(self, name):
        if name in self.where:
            return False
        self.where[name] = len(self.names)
        self.names.append(name)
        return True

    def leave(self, name):
        if name not in self.where:
            return False
        spot = self.where.pop(name)
        last = self.names.pop()
        if last != name:
            self.names[spot] = last
            self.where[last] = spot
        return True

    def draw(self):
        return random.choice(self.names) if self.names else None
