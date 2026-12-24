from collections import deque


def solution(park):
    n, m = len(park), len(park[0])
    starts = [(r, c) for r in range(n) for c in range(m) if park[r][c] in "AB"]
    distance = {start: 0 for start in starts}
    queue = deque(starts)
    while queue:
        r, c = queue.popleft()
        if park[r][c] == "S":
            return distance[r, c]
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= nr < n and 0 <= nc < m and park[nr][nc] != "#" and (nr, nc) not in distance:
                distance[nr, nc] = distance[r, c] + 1
                queue.append((nr, nc))
    return -1
