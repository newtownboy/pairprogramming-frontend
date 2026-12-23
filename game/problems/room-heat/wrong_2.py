def solution(temps):
    n, m = len(temps), len(temps[0])
    row_avg = [sum(row) / m for row in temps]
    col_avg = [sum(col) / n for col in zip(*temps)]
    count = 0
    for i in range(n):
        for j in range(m):
            if row_avg[i] <= temps[i][j] <= col_avg[j]:
                count += 1
    return count
