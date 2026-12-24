def solution(powers):
    row_max = [max(row) for row in powers]
    col_max = [max(col) for col in zip(*powers)]
    return sum(max(r, c) for r in row_max for c in col_max)
