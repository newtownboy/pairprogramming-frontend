def solution(sales, d):
    row_max = [max(row) for row in sales]
    col_min = [min(col) for col in zip(*sales)]
    count = 0
    for i, row in enumerate(sales):
        for j, sold in enumerate(row):
            if sold == row_max[i] and sold - col_min[j] >= d:
                count += 1
    return count
