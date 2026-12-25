def solution(requests, clean):
    from heapq import heappop, heappush
    ended, best, answer = [], 0, 0
    for _, start, end, fee in sorted(requests, key=lambda r: r[1]):
        while ended and ended[0][0] <= start - clean:
            best = max(best, heappop(ended)[1])
        heappush(ended, (end, best + fee))
        answer = max(answer, best + fee)
    return answer
