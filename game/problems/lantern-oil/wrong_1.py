def solution(lanterns, spare):
    return (sum(oil for oil, _ in lanterns) + spare) // sum(burn for _, burn in lanterns)
