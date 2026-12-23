# 측정값마다 지난 기록을 거꾸로 훑어 같은 장비를 찾는다
def solution(devices, values, d):
    count = 0
    for i in range(len(devices)):
        for j in range(i - 1, -1, -1):
            if devices[j] == devices[i]:
                if values[i] - values[j] >= d:
                    count += 1
                break
    return count
