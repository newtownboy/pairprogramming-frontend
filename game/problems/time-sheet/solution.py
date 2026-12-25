def minutes(clock):
    hour, minute = clock.split(":")
    return int(hour) * 60 + int(minute)


def solution(records):
    total = 0
    for record in records:
        start, end = map(minutes, record.split("-"))
        if end <= start:
            end += 24 * 60
        worked = end - start
        total += worked - worked // 240 * 30
    return f"{total // 60}:{total % 60:02d}"
