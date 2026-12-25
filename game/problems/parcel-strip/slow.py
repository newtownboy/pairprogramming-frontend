# 한 글자를 읽을 때마다 띠의 앞을 잘라 낸다
def solution(strip):
    notes, strip = [], list(strip)
    while strip:
        count = ""
        while strip and strip[0].isdigit():
            count += strip.pop(0)
        if not strip:
            break
        mark = strip.pop(0)
        note = ""
        while strip and len(note) < int(count):
            letter = strip.pop(0)
            note = note + letter if mark == ":" else letter + note
        if len(note) == int(count):
            notes.append(note)
    return notes
