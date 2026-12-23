# 방마다 층 평균과 호실 평균을 처음부터 다시 구한다
def solution(temps):
    n, m = len(temps), len(temps[0])
    count = 0
    for i in range(n):
        for j in range(m):
            row_sum = sum(temps[i])
            col_sum = 0
            for r in range(n):
                col_sum += temps[r][j]
            if temps[i][j] * m > row_sum and temps[i][j] * n < col_sum:
                count += 1
    return count
