def solution(stains, count):
    return (max(stains) - min(stains) + count - 1) // count
