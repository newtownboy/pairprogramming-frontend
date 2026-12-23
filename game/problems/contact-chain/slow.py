# 사람마다 연락처 전체를 처음부터 훑어 아는 사람을 찾는다
def solution(n, links, starts, k):
    known = set(starts)
    current = list(starts)
    for _ in range(k):
        following = []
        for person in current:
            for a, b in links:
                if a == person and b not in known:
                    known.add(b)
                    following.append(b)
                elif b == person and a not in known:
                    known.add(a)
                    following.append(a)
        if not following:
            break
        current = following
    return len(known)
