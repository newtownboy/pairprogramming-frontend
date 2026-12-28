# 자리에 와 있는 고리를 도는 방향의 반대로 셈
def solution(hooks, dry, orders):
    hung = {}
    total = 0
    answer = []
    for order in orders:
        kind, number, *name = order.split()
        if kind == "TURN":
            total += int(number)
            continue
        hook = (int(number) + total) % hooks
        if kind == "HANG":
            if hook not in hung:
                hung[hook] = (name[0], total)
        elif hook in hung and total - hung[hook][1] >= dry:
            answer.append(hung.pop(hook)[0])
        else:
            answer.append("-")
    return answer
