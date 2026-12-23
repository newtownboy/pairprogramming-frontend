def solution(seats, k):
    row_people = [sum(row) for row in seats]
    col_people = [sum(col) for col in zip(*seats)]
    count = 0
    for i, row in enumerate(seats):
        for j, seat in enumerate(row):
            if seat == 0 and row_people[i] + col_people[j] >= k:
                count += 1
    return count
