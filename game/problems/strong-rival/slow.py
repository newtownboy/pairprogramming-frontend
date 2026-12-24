# 로봇마다 같은 가로줄과 세로줄을 처음부터 다시 본다
def solution(powers):
    n, m = len(powers), len(powers[0])
    total = 0
    for i in range(n):
        for j in range(m):
            rival = max(powers[i][:j] + powers[i][j + 1:], default=0)
            for r in range(n):
                if r != i and powers[r][j] > rival:
                    rival = powers[r][j]
            total += rival
    return total
