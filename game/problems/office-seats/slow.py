# 빈자리마다 가로줄과 세로줄을 처음부터 다시 센다
def solution(seats, k):
    count = 0
    for i in range(len(seats)):
        for j in range(len(seats[0])):
            if seats[i][j] == 1:
                continue
            people = sum(seats[i])
            for r in range(len(seats)):
                people += seats[r][j]
            if people >= k:
                count += 1
    return count
