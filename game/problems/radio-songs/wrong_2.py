def solution(songs, talk, limit):
    best = [0, 0]
    start = 0
    total = -talk
    for end, song in enumerate(songs):
        total += song + talk
        if total > limit:
            start, total = end, song
            if song > limit:
                start, total = end + 1, -talk
                continue
        if end - start + 1 > best[1]:
            best = [start + 1, end - start + 1]
    return best
