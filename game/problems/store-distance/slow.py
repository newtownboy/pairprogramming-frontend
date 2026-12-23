from collections import deque


# 집마다 가장 가까운 가게를 처음부터 다시 찾는다
def solution(town):
    n, m = len(town), len(town[0])

    def nearest(r, c):
        distance = {(r, c): 0}
        queue = deque([(r, c)])
        while queue:
            r, c = queue.popleft()
            if town[r][c] == "C":
                return distance[r, c]
            for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
                if 0 <= nr < n and 0 <= nc < m and town[nr][nc] != "#" and (nr, nc) not in distance:
                    distance[nr, nc] = distance[r, c] + 1
                    queue.append((nr, nc))
        return -1

    houses = [nearest(r, c) for r in range(n) for c in range(m) if town[r][c] == "H"]
    return -1 if -1 in houses else max(houses)
