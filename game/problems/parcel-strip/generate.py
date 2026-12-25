import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        room, longest = rng.randrange(1, 40), 13
    elif seed % 2:
        # 앞을 한 글자씩 잘라 내는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기
        room, longest = 120000, 30
    else:
        room, longest = 300000, 200
    strip = []
    left = room
    while left > 0:
        count = rng.randrange(longest)
        note = str(count) + rng.choice(":<") + "".join(rng.choice("abcdefgh0123456789:<") for _ in range(count))
        strip.append(note)
        left -= len(note)
    # 길이에서 끊으면 마지막 쪽지가 찢어지기도, 온전하기도 하다
    return ["".join(strip)[:room]]


def edge_cases():
    return [
        ["0:"],
        ["7"],
        ["10:abcdefghij"],
        ["3:abc12"],
        ["3<abc4:ab"],
        ["2:1:1<:0<"],
        ["11<a1:<b2:<c301:z"],
    ]


def check_input(strip):
    assert 1 <= len(strip) <= 300000
    assert set(strip) <= set("abcdefghijklmnopqrstuvwxyz0123456789:<")
