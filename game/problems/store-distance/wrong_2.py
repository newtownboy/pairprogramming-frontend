from collections import deque


def solution(town):
    n, m = len(town), len(town[0])
    stores = [(r, c) for r in range(n) for c in range(m) if town[r][c] == "C"]
    distance = [[-1] * m for _ in range(n)]
    for r, c in stores:
        distance[r][c] = 0
    queue = deque(stores)
    while queue:
        r, c = queue.popleft()
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= nr < n and 0 <= nc < m and town[nr][nc] != "#" and distance[nr][nc] == -1:
                distance[nr][nc] = distance[r][c] + 1
                if town[nr][nc] != "H":
                    queue.append((nr, nc))
    houses = [distance[r][c] for r in range(n) for c in range(m) if town[r][c] == "H"]
    return -1 if -1 in houses else max(houses)
