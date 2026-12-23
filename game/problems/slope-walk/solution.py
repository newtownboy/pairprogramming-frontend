from collections import deque


def solution(heights, gap):
    n, m = len(heights), len(heights[0])
    steps = [[-1] * m for _ in range(n)]
    steps[0][0] = 0
    queue = deque([(0, 0)])
    while queue:
        r, c = queue.popleft()
        for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
            if 0 <= nr < n and 0 <= nc < m and steps[nr][nc] == -1:
                if abs(heights[nr][nc] - heights[r][c]) <= gap:
                    steps[nr][nc] = steps[r][c] + 1
                    queue.append((nr, nc))
    return steps[-1][-1]
