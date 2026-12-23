# 처음 보는 방문인지, 몇 곳째인지를 매번 지난 기록 전체에서 찾는다
def solution(visits, k):
    seen = []
    winners = []
    for visit in visits:
        if visit in seen:
            continue
        seen.append(visit)
        count = 0
        for name, _ in seen:
            if name == visit[0]:
                count += 1
        if count == k:
            winners.append(visit[0])
    return winners
