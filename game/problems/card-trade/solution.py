def solution(people):
    waiting = {}
    seated = 0
    chairs = 0
    for have, want in people:
        if waiting.get((want, have), 0) > 0:
            waiting[want, have] -= 1
            seated -= 1
        else:
            waiting[have, want] = waiting.get((have, want), 0) + 1
            seated += 1
            chairs = max(chairs, seated)
    return chairs
