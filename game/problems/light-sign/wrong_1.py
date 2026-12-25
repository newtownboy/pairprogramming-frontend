def solution(text, buttons):
    shift, flipped, swapped = 0, False, False
    for button in buttons:
        if button == "F":
            flipped = not flipped
        elif button == "C":
            swapped = not swapped
        else:
            way, k = button.split()
            shift += int(k) if way == "L" else -int(k)
    shift %= len(text)
    text = text[shift:] + text[:shift]
    if flipped:
        text = text[::-1]
    return text.swapcase() if swapped else text
