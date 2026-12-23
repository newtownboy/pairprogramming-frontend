import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        people, places = rng.randrange(1, 5), rng.randrange(1, 5)
        count, k = rng.randrange(1, 15), rng.randrange(1, 4)
    else:
        people, places, count, k = 1000, 100, 10000, 8
    visits = [[f"p{rng.randrange(people)}", f"h{rng.randrange(places)}"] for _ in range(count)]
    return [visits, k]


def edge_cases():
    return [
        [[["a", "x"]], 1],
        [[["a", "x"]], 2],
        [[["a", "x"], ["a", "x"], ["b", "x"]], 1],
        [[["a", "x"], ["a", "x"], ["a", "x"]], 3],
        [[["a", "x"], ["b", "x"], ["b", "y"], ["a", "y"]], 2],
        [[["a", "x"], ["a", "y"], ["a", "z"], ["a", "w"]], 2],
    ]


def check_input(visits, k):
    assert 1 <= len(visits) <= 10000 and 1 <= k <= 100
    for name, place in visits:
        for word in (name, place):
            assert 1 <= len(word) <= 6 and word.isascii() and word.isalnum() and word == word.lower()
