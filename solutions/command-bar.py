class CommandBar:
    def __init__(self, uses):
        self.uses = {}
        self.top = {}
        for command, count in uses.items():
            self._count(command, count)

    def _count(self, command, count):
        self.uses[command] = count
        for end in range(len(command) + 1):
            best = self.top.setdefault(command[:end], [])
            if command not in best:
                best.append(command)
            best.sort(key=lambda c: (-self.uses[c], c))
            del best[3:]

    def suggest(self, prefix):
        return list(self.top.get(prefix, []))

    def ran(self, command):
        self._count(command, self.uses.get(command, 0) + 1)
