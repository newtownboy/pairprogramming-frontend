def solution(temps):
    n, m = len(temps), len(temps[0])
    row_sums = [sum(row) for row in temps]
    col_sums = [sum(col) for col in zip(*temps)]
    count = 0
    for i, row in enumerate(temps):
        for j, temp in enumerate(row):
            # 나눗셈 오차가 없게 양쪽에 개수를 곱해 비교한다
            if temp * m > row_sums[i] and temp * n < col_sums[j]:
                count += 1
    return count
