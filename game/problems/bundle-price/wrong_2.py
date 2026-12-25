def solution(n, bundles):
    none = float("inf")
    cost = [0] + [none] * n
    for count, price in bundles:
        for made in range(n, count - 1, -1):
            cost[made] = min(cost[made], cost[made - count] + price)
    return cost[n] if cost[n] < none else -1
