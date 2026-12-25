def solution(strip):
    notes, at = [], 0
    while at < len(strip):
        mark = at
        while mark < len(strip) and strip[mark].isdigit():
            mark += 1
        if mark == len(strip):
            break
        end = mark + 1 + int(strip[at:mark])
        if end > len(strip):
            break
        note = strip[mark + 1:end]
        notes.append(note[::-1] if strip[mark] == "<" else note)
        at = end
    return notes
