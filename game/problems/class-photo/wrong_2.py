# 1번부터 센 번호를 그대로 나눔
def solution(rows, cols, calls):
    here = [list(range(rows)), list(range(cols))]
    now = [list(range(rows)), list(range(cols))]
    answer = []
    for kind, a, b in calls:
        if kind == 3:
            row, col = divmod(a, cols)
            answer.append([now[0][row] + 1, now[1][col] + 1])
            continue
        who, where = here[kind - 1], now[kind - 1]
        a, b = a - 1, b - 1
        who[a], who[b] = who[b], who[a]
        where[who[a]], where[who[b]] = a, b
    return answer
