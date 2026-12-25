def solution(requests, clean):
    total, last_team, last_end = 0, 0, -clean
    for team, start, end, fee in sorted(requests, key=lambda r: r[2]):
        if start >= last_end + (0 if team == last_team else clean):
            total += fee
            last_team, last_end = team, end
    return total
