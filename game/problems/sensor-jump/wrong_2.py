def solution(devices, values, d):
    last = {}
    count = 0
    for device, value in zip(devices, values):
        if device in last and value - last[device] >= d:
            count += 1
        else:
            last[device] = value
    return count
