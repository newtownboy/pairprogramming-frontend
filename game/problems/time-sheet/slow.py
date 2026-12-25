# 시계를 1분씩 돌리며 센다
def solution(records):
    total = 0
    for record in records:
        start, end = record.split("-")
        hour, minute = map(int, start.split(":"))
        goal = tuple(map(int, end.split(":")))
        worked = 0
        while True:
            minute += 1
            if minute == 60:
                hour, minute = (hour + 1) % 24, 0
            worked += 1
            total += 1
            if worked % 240 == 0:
                total -= 30
            if (hour, minute) == goal:
                break
    return f"{total // 60}:{total % 60:02d}"
