class Sheet:
    def __init__(self):
        self.cells = {}  # cell -> (plain number, cells it uses)
        self.known = {}

    def _uses(self, cell):
        return self.cells.get(cell, (0, []))[1]

    def set(self, cell, text):
        number, uses = 0, []
        for piece in text.lstrip("=").split("+"):
            if piece[0].isalpha():
                uses.append(piece)
            else:
                number += int(piece)
        todo, seen = list(uses), set()
        while todo:
            other = todo.pop()
            if other == cell:
                raise ValueError(f"{cell} would depend on itself")
            if other not in seen:
                seen.add(other)
                todo.extend(self._uses(other))
        self.cells[cell] = (number, uses)
        self.known = {}

    def get(self, cell):
        stack = [cell]
        while stack:
            here = stack[-1]
            if here in self.known:
                stack.pop()
                continue
            number, uses = self.cells.get(here, (0, []))
            missing = [u for u in uses if u not in self.known]
            if missing:
                stack.extend(missing)
            else:
                self.known[here] = number + sum(self.known[u] for u in uses)
                stack.pop()
        return self.known[cell]
