# 가 본 곳을 칸으로만 적어, 같은 칸에 다른 시각으로 다시 서지 못함
from collections import deque


def solution(pond):
    rows, cols = len(pond), len(pond[0])
    r = next(i for i, line in enumerate(pond) if "S" in line)
    c = pond[r].index("S")
    seen = {(r, c)}
    line = deque([(r, c, 0)])
    while line:
        r, c, time = line.popleft()
        if pond[r][c] == "E":
            return time
        time += 1
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= y < rows and 0 <= x < cols and pond[y][x] not in ("#", str(time % 3)) and (y, x) not in seen:
                seen.add((y, x))
                line.append((y, x, time))
    return -1
