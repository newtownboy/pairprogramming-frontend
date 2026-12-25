# 신청마다 앞에 받을 수 있는 신청을 모두 살핀다
def solution(requests, clean):
    done = []
    answer = 0
    for team, start, end, fee in sorted(requests, key=lambda r: r[1]):
        before = 0
        for other, ended, value in done:
            if value > before and ended + (0 if other == team else clean) <= start:
                before = value
        done.append((team, end, before + fee))
        answer = max(answer, before + fee)
    return answer
