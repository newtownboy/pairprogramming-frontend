from heapq import heappop, heappush


def solution(bikes, visits):
    heap = [(0, i) for i in range(1, bikes + 1)]
    answer = []
    for time, ride in visits:
        if heap[0][0] <= time:
            _, bike = heappop(heap)
            heappush(heap, (time + ride, bike))
            answer.append(bike)
        else:
            answer.append(0)
    return answer
