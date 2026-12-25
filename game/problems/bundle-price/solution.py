def solution(n, bundles):
    none = float("inf")
    cost = [0] + [none] * n
    for made in range(1, n + 1):
        for count, price in bundles:
            if count <= made and cost[made - count] + price < cost[made]:
                cost[made] = cost[made - count] + price
    return cost[n] if cost[n] < none else -1
