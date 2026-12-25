def solution(snow, turn):
    best = snow[0]
    for row in snow[1:]:
        next_best = []
        for j, score in enumerate(row):
            near = [k for k in (j - 1, j, j + 1) if 0 <= k < len(row)]
            above = max(near, key=lambda k: best[k])
            next_best.append(score + best[above] - turn * (above != j))
        best = next_best
    return max(best)
