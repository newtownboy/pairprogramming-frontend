def solution(records):
    total = 0
    for record in records:
        start, end = [int(t[:2]) * 60 + int(t[3:]) for t in record.split("-")]
        if end <= start:
            end += 1440
        worked = end - start
        total += worked - (30 if worked >= 240 else 0)
    return f"{total // 60}:{total % 60:02d}"
