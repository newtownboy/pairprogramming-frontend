def solution(strip):
    notes, at = [], 0
    while at + 1 < len(strip):
        if not strip[at].isdigit():
            at += 1
            continue
        end = at + 2 + int(strip[at])
        if end > len(strip):
            break
        note = strip[at + 2:end]
        notes.append(note[::-1] if strip[at + 1] == "<" else note)
        at = end
    return notes
