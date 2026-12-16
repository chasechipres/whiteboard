from collections import deque


def count_busy_groups(rack_map):
    rows = len(rack_map)
    if rows == 0:
        return 0
    cols = len(rack_map[0])
    seen = set()
    groups = 0
    for r in range(rows):
        for c in range(cols):
            if rack_map[r][c] != "#" or (r, c) in seen:
                continue
            groups += 1
            seen.add((r, c))
            q = deque([(r, c)])
            while q:
                y, x = q.popleft()
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < rows and 0 <= nx < cols and rack_map[ny][nx] == "#" and (ny, nx) not in seen:
                        seen.add((ny, nx))
                        q.append((ny, nx))
    return groups
