# 간 칸을 목록에 모아 두고 매번 처음부터 찾는다
def solution(heights, gap):
    n, m = len(heights), len(heights[0])
    visited = [(0, 0)]
    current = [(0, 0)]
    steps = 0
    while current:
        if (n - 1, m - 1) in current:
            return steps
        following = []
        for r, c in current:
            for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
                if not (0 <= nr < n and 0 <= nc < m) or (nr, nc) in visited:
                    continue
                if abs(heights[nr][nc] - heights[r][c]) <= gap:
                    visited.append((nr, nc))
                    following.append((nr, nc))
        current = following
        steps += 1
    return -1
