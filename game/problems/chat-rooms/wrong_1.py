# 같은 날 새로 알게 된 사람을 그날의 다른 대화방에서 바로 셈
def solution(n, rooms, needs, starts):
    known = set(starts)
    day = 0
    while True:
        before = len(known)
        for room, need in zip(rooms, needs):
            if sum(person in known for person in room) >= need:
                known.update(room)
        if len(known) == before:
            return [len(known), day]
        day += 1
