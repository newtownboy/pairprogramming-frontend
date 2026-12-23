import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n = rng.randrange(2, 13)
        count, start_count, k = rng.randrange(0, 13), rng.randrange(1, 3), rng.randrange(0, 5)
    else:
        n, count, start_count, k = 4000, 8000, 3, rng.randrange(20, 41)
    links = []
    for _ in range(count):
        a = rng.randrange(1, n + 1)
        # 가까운 번호끼리 이어 소식이 여러 날에 걸쳐 퍼지게 한다
        b = a + rng.randrange(1, 4 if size == "small" else 300)
        if b > n:
            b = a - 1 if a > 1 else 2
        links.append([a, b] if rng.randrange(2) else [b, a])
    people = list(range(1, n + 1))
    rng.shuffle(people)
    return [n, links, people[:start_count], k]


def edge_cases():
    return [
        [1, [], [1], 0],
        [3, [[1, 2], [2, 3]], [1], 0],
        [3, [[2, 1], [3, 2]], [1], 5],
        [3, [[1, 2], [3, 2]], [1, 3], 1],
        [4, [[1, 2], [1, 2], [2, 3], [3, 1]], [1], 9],
        [5, [[1, 2], [2, 3], [3, 4], [4, 5]], [1, 5], 1],
    ]


def check_input(n, links, starts, k):
    assert 1 <= n <= 4000 and len(links) <= 8000 and 0 <= k <= 4000
    assert all(1 <= a <= n and 1 <= b <= n and a != b for a, b in links)
    assert 1 <= len(starts) == len(set(starts)) and all(1 <= s <= n for s in starts)
