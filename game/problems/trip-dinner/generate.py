import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, top, budget = rng.randrange(1, 6), 10, rng.randrange(4, 26)
    elif seed % 2:
        # 모든 경우를 다 골라 보는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        n, top, budget = 11, 100, 1000
    else:
        n, top, budget = 100, 18, 1000
    menus = []
    for _ in range(n):
        dishes = rng.randrange(1, 4) if size == "small" else 4 if n == 11 else 5
        # 대체로 비쌀수록 만족도가 높다
        prices = [rng.randrange(1, top + 1) for _ in range(dishes)]
        menus.append([[p, min(1000, p * 8 + rng.randrange(1, 60))] for p in prices])
    return [menus, budget]


def edge_cases():
    return [
        [[[[1, 5]]], 1],
        [[[[2, 5]]], 1],
        [[[[3, 9], [3, 7]], [[4, 1]]], 7],
        [[[[9, 40], [1, 30]], [[9, 90], [1, 5]]], 11],
        [[[[1, 1]], [[5, 50]], [[5, 60]]], 10],
        [[[[4, 20], [2, 15]], [[4, 20], [3, 19]], [[4, 20], [1, 2]]], 9],
    ]


def check_input(menus, budget):
    assert 1 <= len(menus) <= 100 and 1 <= budget <= 1000
    assert all(1 <= len(menu) <= 5 for menu in menus)
    assert all(1 <= price <= 100 and 1 <= score <= 1000 for menu in menus for price, score in menu)
