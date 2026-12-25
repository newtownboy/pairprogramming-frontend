def solution(songs, talk, limit):
    best = [0, 0]
    start = total = 0
    for end, song in enumerate(songs):
        total += song + talk
        while total > limit + talk:
            total -= songs[start] + talk
            start += 1
        if end - start + 1 > best[1]:
            best = [start + 1, end - start + 1]
    return best
