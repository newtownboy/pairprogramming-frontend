def solution(text, buttons):
    for button in buttons:
        if button == "F":
            text = text[::-1]
        elif button == "C":
            text = text.swapcase()
        elif button[0] == "L":
            k = int(button[2:])
            text = text[k:] + text[:k]
        else:
            k = int(button[2:])
            text = text[-k:] + text[:-k]
    return text
