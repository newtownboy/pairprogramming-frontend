import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n, count, digits = rng.randrange(1, 7), rng.randrange(0, 10), 1
    else:
        n, count, digits = 10000, 10000, 5
    pool = [f"{letter}{number:0{digits}d}" for letter in "ABC" for number in range(10 ** digits // 5)]
    rng.shuffle(pool)
    codes = pool[:n]
    # 나누어 주지 않은 번호와 다시 쓴 번호가 섞이게 한다
    candidates = pool[:n + n // 5 + 1]
    inputs = [candidates[rng.randrange(len(candidates))] for _ in range(count)]
    return [codes, [rng.randrange(1, 101) * 100 for _ in codes], inputs]


def edge_cases():
    return [
        [["A"], [1], []],
        [["A"], [700], ["A", "A", "A"]],
        [["A", "B", "C"], [100, 200, 400], ["A", "B", "C"]],
        [["A", "B"], [100, 200], ["X", "Y", "B"]],
        [["A1", "A"], [10, 20], ["A", "A1", "A"]],
    ]


def check_input(codes, amounts, inputs):
    assert 1 <= len(codes) == len(amounts) <= 10000 and len(inputs) <= 10000
    assert len(set(codes)) == len(codes)
    assert all(1 <= len(c) <= 8 and c.isascii() and c.isalnum() and c == c.upper() for c in codes + inputs)
    assert all(1 <= a <= 10000 for a in amounts)
