def solution(bikes, visits):
    from heapq import heappop, heappush
    parked = list(range(1, bikes + 1))
    riding = []
    answer = []
    for time, ride in visits:
        while riding and riding[0][0] < time:
            heappush(parked, heappop(riding)[1])
        if parked:
            bike = heappop(parked)
            heappush(riding, (time + ride, bike))
            answer.append(bike)
        else:
            answer.append(0)
    return answer
