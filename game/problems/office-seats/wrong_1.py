def solution(seats, k):
    row_people = [sum(row) for row in seats]
    col_people = [sum(col) for col in zip(*seats)]
    count = 0
    for i in range(len(seats)):
        for j in range(len(seats[0])):
            if row_people[i] + col_people[j] >= k:
                count += 1
    return count
