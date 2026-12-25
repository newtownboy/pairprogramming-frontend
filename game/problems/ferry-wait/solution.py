from bisect import bisect_left


def solution(ferries, people):
    waited = missed = 0
    for left, walk in people:
        arrived = left + walk
        i = bisect_left(ferries, arrived)
        if i == len(ferries):
            missed += 1
        else:
            waited += ferries[i] - arrived
    return [waited, missed]
