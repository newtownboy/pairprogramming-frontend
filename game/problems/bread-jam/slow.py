# 모든 세트를 만들어 줄 세운다
def solution(breads, jams, line, off, k):
    prices = []
    for bread in breads:
        for jam in jams:
            price = bread + jam
            prices.append(price - off if price >= line else price)
    return sorted(prices)[k - 1]
