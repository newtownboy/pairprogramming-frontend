def solution(devices, values, d):
    count = 0
    for i in range(1, len(values)):
        if values[i] - values[i - 1] >= d:
            count += 1
    return count
