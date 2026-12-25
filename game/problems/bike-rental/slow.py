# 손님마다 1번 자전거부터 돌아와 있는지 살핀다
def solution(bikes, visits):
    back = [0] * bikes
    answer = []
    for time, ride in visits:
        for i in range(bikes):
            if back[i] <= time:
                back[i] = time + ride
                answer.append(i + 1)
                break
        else:
            answer.append(0)
    return answer
