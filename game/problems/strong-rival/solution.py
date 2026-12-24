def solution(powers):
    def top_two(line):
        # 로봇이 하나뿐인 줄은 두 번째 값이 0이 된다
        return sorted([0, *line])[-2:]

    row_tops = [top_two(row) for row in powers]
    col_tops = [top_two(col) for col in zip(*powers)]
    total = 0
    for (row_second, row_first), row in zip(row_tops, powers):
        for power, (col_second, col_first) in zip(row, col_tops):
            in_row = row_second if power == row_first else row_first
            in_col = col_second if power == col_first else col_first
            total += max(in_row, in_col)
    return total
