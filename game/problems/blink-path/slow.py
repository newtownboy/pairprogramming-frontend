# 1초마다 서 있을 수 있는 모든 돌판을 다시 구한다
def solution(pond):
    rows, cols = len(pond), len(pond[0])
    now = {(r, c) for r in range(rows) for c in range(cols) if pond[r][c] == "S"}
    for time in range(1, rows * cols * 3 + 1):
        sunk = str(time % 3)
        after = set()
        for r, c in now:
            for y, x in ((r, c), (r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= y < rows and 0 <= x < cols and pond[y][x] not in ("#", sunk):
                    if pond[y][x] == "E":
                        return time
                    after.add((y, x))
        now = after
    return -1
