def solution(lanterns, spare):
    def lasts(nights):
        need = 0
        for oil, burn in lanterns:
            short = burn * nights - oil
            if short > 0:
                need += short
        return need <= spare

    low, high = 0, min((oil + spare) // burn for oil, burn in lanterns)
    while low < high:
        middle = (low + high + 1) // 2
        if lasts(middle):
            low = middle
        else:
            high = middle - 1
    return low
