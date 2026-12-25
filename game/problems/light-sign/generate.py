import random
import string


def generate(seed, size):
    rng = random.Random(seed)
    small = size == "small"
    if small:
        n, q, most = rng.randrange(1, 9), rng.randrange(1, 8), 20
    elif seed % 2:
        # 누를 때마다 새로 만드는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        n, q, most = 5000, 20000, 10 ** 9
    else:
        n, q, most = 50000, 50000, 10 ** 9
    text = "".join(rng.choice(string.ascii_letters) for _ in range(n))
    return [text, [rng.choice(["F", "C", f"L {rng.randrange(1, most + 1)}", f"R {rng.randrange(1, most + 1)}"]) for _ in range(q)]]


def edge_cases():
    return [
        ["a", ["R 1000000000", "C"]],
        ["abcd", ["F", "L 1"]],
        ["abcde", ["L 7"]],
        ["Ab", ["C", "C", "F", "F"]],
        ["abcXYZ", ["F", "R 2", "F", "L 13", "C"]],
    ]


def check_input(text, buttons):
    assert 1 <= len(text) <= 50000 and text.isascii() and text.isalpha()
    assert 1 <= len(buttons) <= 50000
    for button in buttons:
        assert button in ("F", "C") or button[:2] in ("L ", "R ") and 1 <= int(button[2:]) <= 10 ** 9
