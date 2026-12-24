from collections import deque


# 쉼터마다 두 사람까지의 길을 처음부터 다시 찾는다
def solution(park):
    n, m = len(park), len(park[0])

    def needed(r, c):
        distance = {(r, c): 0}
        queue = deque([(r, c)])
        found = 0
        while queue:
            r, c = queue.popleft()
            if park[r][c] in "AB":
                found += 1
                if found == 2:
                    return distance[r, c]
            for nr, nc in ((r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)):
                if 0 <= nr < n and 0 <= nc < m and park[nr][nc] != "#" and (nr, nc) not in distance:
                    distance[nr, nc] = distance[r, c] + 1
                    queue.append((nr, nc))
        return -1

    times = [needed(r, c) for r in range(n) for c in range(m) if park[r][c] == "S"]
    return min((t for t in times if t != -1), default=-1)
