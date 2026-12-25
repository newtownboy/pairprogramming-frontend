def solution(lanterns, spare):
    return min((oil + spare) // burn for oil, burn in lanterns)
