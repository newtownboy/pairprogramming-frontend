from collections import deque


# 사람마다 가장 가까운 비상구를 처음부터 다시 찾는다
def solution(floor, t):
    n, m = len(floor), len(floor[0])

    def nearest(r, c):
        distance = {(r, c): 0}
        queue = deque([(r, c)])
        while queue:
            r, c = queue.popleft()
            if floor[r][c] == "E":
                return distance[r, c]
            for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
                if 0 <= nr < n and 0 <= nc < m and floor[nr][nc] != "#" and (nr, nc) not in distance:
                    distance[nr, nc] = distance[r, c] + 1
                    queue.append((nr, nc))
        return t + 1

    return sum(nearest(r, c) <= t for r in range(n) for c in range(m) if floor[r][c] == "P")
