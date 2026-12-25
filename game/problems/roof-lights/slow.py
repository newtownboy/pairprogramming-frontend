# 집마다 오른쪽 집을 하나씩 살핀다
def solution(heights):
    total = 0
    for i in range(len(heights)):
        for j in range(i + 1, len(heights)):
            if heights[j] >= heights[i]:
                total += j - i
                break
    return total
