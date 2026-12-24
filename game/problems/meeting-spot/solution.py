from collections import deque


def solution(park):
    n, m = len(park), len(park[0])

    def distances(who):
        start = next((r, c) for r in range(n) for c in range(m) if park[r][c] == who)
        distance = [[-1] * m for _ in range(n)]
        distance[start[0]][start[1]] = 0
        queue = deque([start])
        while queue:
            r, c = queue.popleft()
            for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
                if 0 <= nr < n and 0 <= nc < m and park[nr][nc] != "#" and distance[nr][nc] == -1:
                    distance[nr][nc] = distance[r][c] + 1
                    queue.append((nr, nc))
        return distance

    from_a, from_b = distances("A"), distances("B")
    times = [
        max(from_a[r][c], from_b[r][c])
        for r in range(n)
        for c in range(m)
        if park[r][c] == "S" and from_a[r][c] != -1 and from_b[r][c] != -1
    ]
    return min(times, default=-1)
