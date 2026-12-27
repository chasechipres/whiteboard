class Board:
    def __init__(self, size, need=None):
        self.size = size
        self.need = need or size
        self.pieces = {}
        self.moves = []
        self.won = None

    def _run(self, row, col, dr, dc, player):
        length = 0
        while length < self.need and self.pieces.get((row + dr, col + dc)) == player:
            row += dr
            col += dc
            length += 1
        return length

    def place(self, row, col, player):
        if self.won is not None:
            raise ValueError("the game is over")
        if not (0 <= row < self.size and 0 <= col < self.size) or (row, col) in self.pieces:
            raise ValueError("that spot isn't free")
        self.pieces[(row, col)] = player
        self.moves.append((row, col, player))
        for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
            if 1 + self._run(row, col, dr, dc, player) + self._run(row, col, -dr, -dc, player) >= self.need:
                self.won = player
                return True
        return False

    def undo(self):
        if not self.moves:
            return None
        row, col, player = self.moves.pop()
        del self.pieces[(row, col)]
        self.won = None
        return row, col, player

    def winner(self):
        return self.won
