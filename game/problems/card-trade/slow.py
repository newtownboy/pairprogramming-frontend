# 사람이 올 때마다 기다리는 사람을 처음부터 한 명씩 본다
def solution(people):
    waiting = []
    chairs = 0
    for have, want in people:
        for i in range(len(waiting)):
            if waiting[i][0] == want and waiting[i][1] == have:
                waiting.pop(i)
                break
        else:
            waiting.append((have, want))
            chairs = max(chairs, len(waiting))
    return chairs
