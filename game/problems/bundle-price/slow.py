# 처음 살 묶음을 하나씩 골라 보고, 남은 수마다 처음부터 다시 고른다
def solution(n, bundles):
    none = float("inf")

    def buy(left):
        if left == 0:
            return 0
        best = none
        for count, price in bundles:
            if count <= left:
                best = min(best, buy(left - count) + price)
        return best

    answer = buy(n)
    return answer if answer < none else -1
