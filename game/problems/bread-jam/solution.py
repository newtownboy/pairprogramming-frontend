def solution(breads, jams, line, off, k):
    breads, jams = sorted(breads), sorted(jams, reverse=True)

    def count(most):
        """더한 값이 most 이하인 짝의 수"""
        pairs, j = 0, 0
        for bread in breads:
            while j < len(jams) and bread + jams[j] > most:
                j += 1
            if j == len(jams):
                break
            pairs += len(jams) - j
        return pairs

    full = count(line - 1)

    def cheap(price):
        """깎은 뒤의 값이 price 이하인 세트의 수"""
        if price >= line:
            return count(price + off)
        return count(price) + max(0, count(price + off) - full)

    low, high = 0, breads[-1] + jams[0]
    while low < high:
        middle = (low + high) // 2
        if cheap(middle) >= k:
            high = middle
        else:
            low = middle + 1
    return low
