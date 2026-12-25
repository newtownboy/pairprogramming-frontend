def solution(rows, cols, calls):
    # here[k]: 지금 k번째에 와 있는 처음 줄, now[k]: 처음 k번째 줄이 지금 있는 곳. 앞은 줄, 뒤는 왼쪽에서 몇 번째
    here = [list(range(rows)), list(range(cols))]
    now = [list(range(rows)), list(range(cols))]
    answer = []
    for kind, a, b in calls:
        if kind == 3:
            row, col = divmod(a - 1, cols)
            answer.append([now[0][row] + 1, now[1][col] + 1])
            continue
        who, where = here[kind - 1], now[kind - 1]
        a, b = a - 1, b - 1
        who[a], who[b] = who[b], who[a]
        where[who[a]], where[who[b]] = a, b
    return answer
