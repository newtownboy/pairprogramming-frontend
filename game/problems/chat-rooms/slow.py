# 날마다 모든 대화방에서 아는 사람을 다시 센다
def solution(n, rooms, needs, starts):
    known = set(starts)
    day = 0
    while True:
        after = set(known)
        for room, need in zip(rooms, needs):
            if sum(person in known for person in room) >= need:
                after.update(room)
        if len(after) == len(known):
            return [len(known), day]
        known = after
        day += 1
