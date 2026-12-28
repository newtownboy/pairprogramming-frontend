import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        people, menus, length = rng.randrange(1, 6), rng.randrange(1, 5), rng.randrange(1, 13)
    elif seed % 2:
        # 기록마다 모든 메뉴를 훑는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        people, menus, length = 22000, 22000, 22000
    else:
        people, menus, length = 40000, 60000, 100000
    # 같은 수가 이어지지 않게 번호를 넓게 흩는다
    most = 10 ** 9 if size == "large" else 20
    names, dishes = rng.sample(range(1, most + 1), people), rng.sample(range(1, most + 1), menus)
    return [[[rng.choice(names), rng.choice(dishes)] for _ in range(length)]]


def edge_cases():
    return [
        [[[5, 5]]],
        [[[1, 1], [1, 2]]],
        [[[1, 1], [2, 1], [2, 2]]],
        [[[1, 1], [2, 1], [1, 1], [3, 2]]],
        [[[1, 1], [2, 1], [3, 1], [4, 2], [5, 2], [3, 2], [4, 1], [5, 3]]],
        [[[1000000000, 1000000000], [1, 1000000000], [1000000000, 1]]],
    ]


def check_input(tags):
    assert 1 <= len(tags) <= 100000
    assert all(len(tag) == 2 and all(1 <= number <= 10 ** 9 for number in tag) for tag in tags)
