def solution(visits, k):
    places = {}
    winners = []
    for name, place in visits:
        visited = places.setdefault(name, set())
        if place not in visited:
            visited.add(place)
            if len(visited) == k:
                winners.append(name)
    return winners
