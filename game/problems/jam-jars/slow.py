# 손님마다 모든 병을 살핀다
def solution(jars, guests):
    jars = jars[:]
    for _ in range(guests):
        best = 0
        for i, amount in enumerate(jars):
            if amount > jars[best]:
                best = i
        jars[best] -= jars[best] // 2
    return jars
