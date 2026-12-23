def solution(visits, k):
    counts = {}
    winners = []
    for name, _ in visits:
        counts[name] = counts.get(name, 0) + 1
        if counts[name] == k:
            winners.append(name)
    return winners
