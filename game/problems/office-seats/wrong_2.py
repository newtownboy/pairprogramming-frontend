def solution(seats, k):
    n = len(seats)
    row_people = [0] * n
    col_people = [0] * n
    for i in range(n):
        for j in range(n):
            row_people[i] += seats[i][j]
            col_people[j] += seats[i][j]
    count = 0
    for i in range(n):
        for j in range(n):
            if seats[i][j] == 0 and row_people[i] + col_people[j] >= k:
                count += 1
    return count
