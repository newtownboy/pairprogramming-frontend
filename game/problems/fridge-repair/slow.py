# 한 대 고칠 때마다 남은 냉장고를 모두 다시 견준다
def solution(fridges):
    left = list(fridges)
    now = 0
    total = 0
    while left:
        best = 0
        for i in range(len(left)):
            if left[i][1] * left[best][0] > left[best][1] * left[i][0]:
                best = i
        minutes, loss = left.pop(best)
        now += minutes
        total += now * loss
    return total
