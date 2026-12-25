# 지금 줄 번호와 처음 줄 번호를 섞어 씀
def solution(rows, cols, calls):
    row_now = list(range(rows))
    col_now = list(range(cols))
    answer = []
    for kind, a, b in calls:
        if kind == 1:
            row_now[a - 1], row_now[b - 1] = row_now[b - 1], row_now[a - 1]
        elif kind == 2:
            col_now[a - 1], col_now[b - 1] = col_now[b - 1], col_now[a - 1]
        else:
            row, col = divmod(a - 1, cols)
            answer.append([row_now[row] + 1, col_now[col] + 1])
    return answer
