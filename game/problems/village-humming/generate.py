import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        return [[[rng.randrange(1, 4)] + [rng.randrange(1, 4) for _ in range(rng.randrange(1, 4))] for _ in range(rng.randrange(1, 11))]]
    # 앞을 하나씩 살피는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기와 가장 큰 크기
    n = 4500 if seed % 2 else 50000
    tunes = [[rng.randrange(1, 900000) for _ in range(6)] for _ in range(n // 2)]
    songs = []
    for _ in range(n):
        up = rng.randrange(100000)
        songs.append([rng.randrange(1, 1001)] + [note + up for note in rng.choice(tunes)])
    return [songs]


def edge_cases():
    return [
        [[[1, 1]]],
        [[[1, 4, 6], [1, 5, 7], [1, 4, 6]]],
        [[[1, 4, 6], [2, 5, 7], [2, 9, 11], [2, 4, 6], [1, 1, 3]]],
        [[[3, 1, 2, 3], [1, 1, 2], [2, 2, 3], [4, 5, 6, 7]]],
        [[[1, 2, 1], [2, 1, 2], [3, 1000000, 999999]]],
        [[[1, 1, 1], [2, 1], [3, 5, 5], [4, 7]]],
    ]


def check_input(songs):
    assert 1 <= len(songs) <= 50000 and sum(len(song) - 1 for song in songs) <= 300000
    for song in songs:
        assert len(song) >= 2 and all(1 <= value <= 10 ** 6 for value in song)
