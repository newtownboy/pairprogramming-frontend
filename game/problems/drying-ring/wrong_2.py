# 이미 빨래가 걸린 고리에 또 걸어 앞의 빨래를 덮어씀
def solution(hooks, dry, orders):
    hung = {}
    total = 0
    answer = []
    for order in orders:
        kind, number, *name = order.split()
        if kind == "TURN":
            total += int(number)
            continue
        hook = (int(number) - total) % hooks
        if kind == "HANG":
            hung[hook] = (name[0], total)
        elif hook in hung and total - hung[hook][1] >= dry:
            answer.append(hung.pop(hook)[0])
        else:
            answer.append("-")
    return answer
