# 시작하는 노래마다 처음부터 다시 더한다
def solution(songs, talk, limit):
    best = [0, 0]
    for start in range(len(songs)):
        total = -talk
        for end in range(start, len(songs)):
            total += songs[end] + talk
            if total > limit:
                break
            if end - start + 1 > best[1]:
                best = [start + 1, end - start + 1]
    return best
