def solution(records):
    total = 0
    for record in records:
        start, end = [int(t[:2]) * 60 + int(t[3:]) for t in record.split("-")]
        worked = (end - start) % 1440
        total += worked - worked // 240 * 30
    return f"{total // 60}:{total % 60:02d}"
