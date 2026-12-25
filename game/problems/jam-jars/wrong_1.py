from heapq import heapify, heapreplace


def solution(jars, guests):
    heap = [(-amount, -i) for i, amount in enumerate(jars)]
    heapify(heap)
    for _ in range(guests):
        amount, i = heap[0]
        amount = -amount
        heapreplace(heap, (-(amount - amount // 2), i))
    left = [0] * len(jars)
    for amount, i in heap:
        left[-i] = -amount
    return left
