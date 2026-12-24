def solution(people):
    waiting = set()
    seated = 0
    chairs = 0
    for have, want in people:
        if (want, have) in waiting:
            seated -= 1
        else:
            waiting.add((have, want))
            seated += 1
            chairs = max(chairs, seated)
    return chairs
