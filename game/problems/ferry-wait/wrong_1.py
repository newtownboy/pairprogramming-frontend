from bisect import bisect_right


def solution(ferries, people):
    waited = missed = 0
    for left, walk in people:
        i = bisect_right(ferries, left + walk)
        if i == len(ferries):
            missed += 1
        else:
            waited += ferries[i] - left - walk
    return [waited, missed]
