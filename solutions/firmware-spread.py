def rounds_needed(floor):
    grid = [list(row) for row in floor]
    edge = [(r, c) for r, row in enumerate(grid) for c, cell in enumerate(row) if cell == "U"]
    old = sum(row.count("o") for row in grid)
    rounds = 0
    while old and edge:
        rounds += 1
        fresh = []
        for r, c in edge:
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < len(grid) and 0 <= nc < len(grid[nr]) and grid[nr][nc] == "o":
                    grid[nr][nc] = "U"
                    fresh.append((nr, nc))
        old -= len(fresh)
        edge = fresh
    return -1 if old else rounds
