import heapq


def solution(people, jobs):
    jobs = sorted(jobs)
    pays = []
    total = 0
    i = 0
    for person in sorted(people):
        while i < len(jobs) and jobs[i][0] <= person:
            heapq.heappush(pays, -jobs[i][1])
            i += 1
        if pays:
            total -= heapq.heappop(pays)
    return total
