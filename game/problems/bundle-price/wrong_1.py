def solution(n, bundles):
    total = 0
    for count, price in sorted(bundles, key=lambda b: b[1] / b[0]):
        total += n // count * price
        n %= count
    return total if n == 0 else -1
