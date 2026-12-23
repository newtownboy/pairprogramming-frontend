from collections import deque


def solution(floor, t):
    n, m = len(floor), len(floor[0])
    exits = [(r, c) for r in range(n) for c in range(m) if floor[r][c] == "E"]
    distance = [[-1] * m for _ in range(n)]
    for r, c in exits:
        distance[r][c] = 0
    queue = deque(exits)
    count = 0
    while queue:
        r, c = queue.popleft()
        if floor[r][c] == "P" and distance[r][c] <= t:
            count += 1
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= nr < n and 0 <= nc < m and floor[nr][nc] != "#" and distance[nr][nc] == -1:
                distance[nr][nc] = distance[r][c] + 1
                queue.append((nr, nc))
    return count
