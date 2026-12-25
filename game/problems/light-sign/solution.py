def solution(text, buttons):
    # 원래 글자를 shift칸 왼쪽으로 민 뒤, flipped면 뒤집은 것이 지금 모습
    shift, flipped, swapped = 0, False, False
    for button in buttons:
        if button == "F":
            flipped = not flipped
        elif button == "C":
            swapped = not swapped
        else:
            way, k = button.split()
            left = (way == "L") != flipped
            shift += int(k) if left else -int(k)
    shift %= len(text)
    text = text[shift:] + text[:shift]
    if flipped:
        text = text[::-1]
    return text.swapcase() if swapped else text
