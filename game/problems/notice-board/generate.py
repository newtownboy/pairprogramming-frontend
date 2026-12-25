import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        room, width, longest = rng.randrange(1, 30), rng.randrange(1, 9), 12
    elif seed % 2:
        # 남은 글을 매번 다시 나누는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        room, width, longest = 60000, 40, 10
    else:
        room, width, longest = 300000, 30, 60
    words = []
    while room > 0:
        word = "".join(rng.choice("abcdefghijklmnopqrstuvwxyz") for _ in range(min(room, rng.randrange(1, longest + 1))))
        words.append(word)
        room -= len(word) + 1
    return [" ".join(words), width]


def edge_cases():
    return [
        ["a", 1],
        ["ab c d", 1],
        ["abcde f", 4],
        ["ab cd ef", 5],
        ["ab cd ef", 4],
        ["abc abcdef g hi", 3],
        ["hello", 100],
    ]


def check_input(text, width):
    assert 1 <= len(text) <= 300000 and 1 <= width <= 100
    assert all(word.isascii() and word.isalpha() and word.islower() for word in text.split(" "))
