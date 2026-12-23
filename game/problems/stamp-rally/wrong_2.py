def solution(visits, k):
    places = {}
    for name, place in visits:
        places.setdefault(name, set()).add(place)
    return [name for name, visited in places.items() if len(visited) >= k]
