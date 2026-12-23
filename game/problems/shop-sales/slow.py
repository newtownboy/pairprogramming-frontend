# 칸마다 지점의 최댓값과 상품의 최솟값을 처음부터 다시 구한다
def solution(sales, d):
    count = 0
    for i in range(len(sales)):
        for j in range(len(sales[0])):
            best = max(sales[i])
            least = sales[i][j]
            for r in range(len(sales)):
                if sales[r][j] < least:
                    least = sales[r][j]
            if sales[i][j] == best and sales[i][j] - least >= d:
                count += 1
    return count
