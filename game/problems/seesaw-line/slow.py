# 시작하는 아이마다 끝까지 더해 본다
def solution(kids):
    best = [0, 0]
    for start in range(len(kids)):
        total = 0
        for end in range(start, len(kids)):
            total += kids[end]
            if total == 0 and end - start + 1 > best[1]:
                best = [start + 1, end - start + 1]
    return best
