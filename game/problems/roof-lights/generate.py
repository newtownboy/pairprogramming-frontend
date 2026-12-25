import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        return [[rng.randrange(1, 8) for _ in range(rng.randrange(1, 11))]]
    # 오른쪽을 하나씩 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기와 가장 큰 크기
    n = 14000 if seed % 2 else 200000
    # 대체로 낮아지다가 가끔 올라가야 멀리까지 살피게 된다
    return [[10 ** 9 - i * 4000 + (rng.randrange(20000) if rng.random() < 0.3 else 0) - 20000 for i in range(n)]]


def edge_cases():
    return [
        [[7]],
        [[3, 3, 3]],
        [[5, 4, 3, 2, 1]],
        [[1, 2, 3, 4, 5]],
        [[9, 1, 8, 2, 8, 9]],
        [[1000000000, 1, 1000000000]],
    ]


def check_input(heights):
    assert 1 <= len(heights) <= 200000
    assert all(1 <= h <= 10 ** 9 for h in heights)
