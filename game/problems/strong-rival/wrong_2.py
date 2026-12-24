def solution(powers):
    rows = [sorted(set(row), reverse=True) + [0] for row in powers]
    cols = [sorted(set(col), reverse=True) + [0] for col in zip(*powers)]
    total = 0
    for i, row in enumerate(powers):
        for j, power in enumerate(row):
            in_row = rows[i][1] if power == rows[i][0] else rows[i][0]
            in_col = cols[j][1] if power == cols[j][0] else cols[j][0]
            total += max(in_row, in_col)
    return total
