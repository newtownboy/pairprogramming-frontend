# 돌릴 때마다 모든 고리를 옮기고, 빨래마다 돈 칸을 더한다
def solution(hooks, dry, orders):
    ring = [None] * hooks
    answer = []
    for order in orders:
        kind, number, *name = order.split()
        number = int(number)
        if kind == "TURN":
            cut = hooks - number % hooks
            ring = [each and (each[0], each[1] + number) for each in ring[cut:] + ring[:cut]]
        elif kind == "HANG":
            if ring[number] is None:
                ring[number] = (name[0], 0)
        elif ring[number] and ring[number][1] >= dry:
            answer.append(ring[number][0])
            ring[number] = None
        else:
            answer.append("-")
    return answer
