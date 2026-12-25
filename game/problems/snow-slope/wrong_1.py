def solution(snow, turn):
    answer = None
    for j in range(len(snow[0])):
        total = snow[0][j]
        for row in snow[1:]:
            near = [k for k in (j, j - 1, j + 1) if 0 <= k < len(row)]
            there = max(near, key=lambda k: row[k] - turn * (k != j))
            total += row[there] - turn * (there != j)
            j = there
        answer = total if answer is None else max(answer, total)
    return answer
