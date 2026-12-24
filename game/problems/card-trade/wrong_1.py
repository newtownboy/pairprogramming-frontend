def solution(people):
    waiting = set()
    chairs = 0
    for have, want in people:
        if (want, have) in waiting:
            waiting.remove((want, have))
        else:
            waiting.add((have, want))
            chairs = max(chairs, len(waiting))
    return chairs
