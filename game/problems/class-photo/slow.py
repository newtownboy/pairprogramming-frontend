# 학생을 한 명씩 옮기고, 물을 때마다 처음부터 찾는다
def solution(rows, cols, calls):
    grid = [[r * cols + c + 1 for c in range(cols)] for r in range(rows)]
    answer = []
    for kind, a, b in calls:
        if kind == 1:
            for c in range(cols):
                grid[a - 1][c], grid[b - 1][c] = grid[b - 1][c], grid[a - 1][c]
        elif kind == 2:
            for row in grid:
                row[a - 1], row[b - 1] = row[b - 1], row[a - 1]
        else:
            for r, row in enumerate(grid):
                for c in range(cols):
                    if row[c] == a:
                        answer.append([r + 1, c + 1])
    return answer
