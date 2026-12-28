import random

NAMES = ("sock", "hat", "towel", "shirt", "scarf", "glove")


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        hooks, count, most, dry = rng.randrange(1, 5), rng.randrange(6, 21), 4, rng.randrange(1, 7)
    elif seed % 2:
        # 돌릴 때마다 모두 옮기는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        hooks, count, most, dry = 3000, 20000, 10 ** 6, 10 ** 9
    else:
        hooks, count, most, dry = 50000, 50000, 10 ** 6, 10 ** 9
    orders = []
    for _ in range(count):
        kind, spot = rng.choice(("TURN", "HANG", "TAKE")), rng.randrange(hooks)
        orders.append({"TURN": f"TURN {rng.randrange(1, most + 1)}", "HANG": f"HANG {spot} {rng.choice(NAMES)}", "TAKE": f"TAKE {spot}"}[kind])
    return [hooks, dry, orders]


def edge_cases():
    return [
        [1, 1, ["TAKE 0", "HANG 0 sock", "TAKE 0", "TURN 1", "TAKE 0", "TAKE 0"]],
        [5, 3, ["HANG 4 hat", "TURN 2", "TAKE 1", "TURN 1", "TAKE 2"]],
        [3, 4, ["HANG 0 sock", "TURN 3", "HANG 0 hat", "TURN 3", "TAKE 0"]],
        [3, 2, ["HANG 0 sock", "TURN 3", "TAKE 0", "HANG 0 hat", "TAKE 0", "TURN 1", "TAKE 1", "TURN 1", "TAKE 2"]],
        [7, 1000000000, ["HANG 6 towel", "TURN 1000000000", "TAKE 5", "TAKE 4", "TAKE 3"]],
        [2, 9, ["TURN 5"]],
    ]


def check_input(hooks, dry, orders):
    assert 1 <= hooks <= 50000 and 1 <= dry <= 10 ** 9 and 1 <= len(orders) <= 50000
    for order in orders:
        kind, number, *name = order.split(" ")
        assert kind in ("TURN", "HANG", "TAKE") and len(name) == (kind == "HANG")
        assert 1 <= int(number) <= 10 ** 9 if kind == "TURN" else 0 <= int(number) < hooks
        assert all(1 <= len(each) <= 6 and each.isascii() and each.isalpha() and each.islower() for each in name)
