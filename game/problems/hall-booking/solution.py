from heapq import heappop, heappush


def solution(requests, clean):
    # 끝났지만 아직 표에 넣지 않은 신청. 같은 모임용과, 치우는 시간까지 지나야 하는 모두용
    for_team, for_all = [], []
    best_team, best_all = {}, 0
    answer = 0
    for team, start, end, fee in sorted(requests, key=lambda r: r[1]):
        while for_team and for_team[0][0] <= start:
            _, ended, value = heappop(for_team)
            best_team[ended] = max(best_team.get(ended, 0), value)
        while for_all and for_all[0][0] <= start - clean:
            best_all = max(best_all, heappop(for_all)[1])
        value = fee + max(best_all, best_team.get(team, 0))
        heappush(for_team, (end, team, value))
        heappush(for_all, (end, value))
        answer = max(answer, value)
    return answer
