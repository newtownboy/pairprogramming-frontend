# 전화마다 지난 기록을 거꾸로 훑어 같은 고객을 찾는다
def solution(times, callers, t):
    count = 0
    for i in range(len(times)):
        for j in range(i - 1, -1, -1):
            if callers[j] == callers[i]:
                if times[i] - times[j] <= t:
                    count += 1
                break
    return count
