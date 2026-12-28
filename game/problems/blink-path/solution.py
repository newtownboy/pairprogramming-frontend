from collections import deque


def solution(pond):
    rows, cols = len(pond), len(pond[0])
    r = next(i for i, line in enumerate(pond) if "S" in line)
    c = pond[r].index("S")
    seen = {(r, c, 0)}
    line = deque([(r, c, 0)])
    while line:
        r, c, time = line.popleft()
        if pond[r][c] == "E":
            return time
        time += 1
        phase = time % 3
        sunk = str(phase)
        for y, x in ((r, c), (r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= y < rows and 0 <= x < cols and pond[y][x] not in ("#", sunk) and (y, x, phase) not in seen:
                seen.add((y, x, phase))
                line.append((y, x, time))
    return -1
