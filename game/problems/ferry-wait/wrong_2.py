from bisect import bisect_left


def solution(ferries, people):
    waited = missed = 0
    for left, walk in people:
        i = bisect_left(ferries, left)
        if i == len(ferries) or ferries[i] < left + walk:
            missed += 1
        else:
            waited += ferries[i] - left - walk
    return [waited, missed]
