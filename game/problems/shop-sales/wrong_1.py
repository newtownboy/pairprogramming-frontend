def solution(sales, d):
    col_min = [min(col) for col in zip(*sales)]
    count = 0
    for row in sales:
        best = row.index(max(row))
        if row[best] - col_min[best] >= d:
            count += 1
    return count
