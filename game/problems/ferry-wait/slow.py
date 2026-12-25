# 사람마다 첫 배부터 하나씩 살핀다
def solution(ferries, people):
    waited = missed = 0
    for left, walk in people:
        for ferry in ferries:
            if ferry >= left + walk:
                waited += ferry - left - walk
                break
        else:
            missed += 1
    return [waited, missed]
