import random


def generate(seed, size):
    rng = random.Random(seed)
    if size == "small":
        n = rng.randrange(4, 11)
        rooms = [rng.sample(range(1, n + 1), rng.randrange(2, 5)) for _ in range(rng.randrange(3, 9))]
        return [n, rooms, [rng.randrange(1, 3) for _ in rooms], rng.sample(range(1, n + 1), rng.randrange(1, 3))]
    # 날마다 모두 다시 세는 풀이가 몇 초 만에 끝나 "느리다"는 답을 받을 크기와 가장 큰 크기
    n = 4500 if seed % 2 else 50000
    people = rng.sample(range(1, n + 1), n)
    # 이웃한 두 방이 두 사람씩 겹쳐, 한 방씩 차례로 퍼지게 한다
    rooms = [people[i:i + 5] for i in range(0, n - 4, 3)]
    needs = [rng.randrange(1, 3) for _ in rooms]
    # 거의 다 알아야 말을 꺼내는 방을 섞는다
    for _ in range(len(rooms) // 2):
        room = rng.sample(people, 4)
        rooms.append(room)
        needs.append(len(room))
    order = rng.sample(range(len(rooms)), len(rooms))
    return [n, [rng.sample(rooms[i], len(rooms[i])) for i in order], [needs[i] for i in order], people[:2]]


def edge_cases():
    return [
        [1, [[1]], [1], [1]],
        [3, [[1, 2], [2, 3]], [1, 1], [1]],
        [3, [[1, 2], [2, 1]], [1, 2], [1]],
        [4, [[1, 2, 3], [3, 4]], [2, 1], [1]],
        [4, [[1, 2, 3], [3, 4]], [2, 1], [2, 1]],
        [5, [[4, 5], [3, 4], [2, 3], [1, 2]], [1, 1, 1, 1], [1]],
        [6, [[1, 2, 3, 4], [1, 5], [4, 5, 6]], [1, 1, 3], [1]],
    ]


def check_input(n, rooms, needs, starts):
    assert 1 <= n <= 50000 and 1 <= len(rooms) == len(needs) <= 50000
    assert sum(map(len, rooms)) <= 200000
    for room, need in zip(rooms, needs):
        assert room and len(set(room)) == len(room) and all(1 <= person <= n for person in room)
        assert 1 <= need <= len(room)
    assert starts and len(set(starts)) == len(starts) and all(1 <= person <= n for person in starts)
