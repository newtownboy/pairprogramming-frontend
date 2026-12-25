# 깎기 전의 값으로 순서를 정한 다음 깎음
def solution(breads, jams, line, off, k):
    breads, jams = sorted(breads), sorted(jams, reverse=True)

    def count(most):
        pairs, j = 0, 0
        for bread in breads:
            while j < len(jams) and bread + jams[j] > most:
                j += 1
            pairs += len(jams) - j
        return pairs

    low, high = 0, breads[-1] + jams[0]
    while low < high:
        middle = (low + high) // 2
        if count(middle) >= k:
            high = middle
        else:
            low = middle + 1
    return low - off if low >= line else low
