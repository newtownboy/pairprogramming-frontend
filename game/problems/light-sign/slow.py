# 단추를 누를 때마다 전광판 전체를 새로 만든다
def solution(text, buttons):
    lights = list(text)
    for button in buttons:
        if button == "F":
            lights = [lights[i] for i in range(len(lights) - 1, -1, -1)]
        elif button == "C":
            lights = [c.lower() if c.isupper() else c.upper() for c in lights]
        else:
            way, k = button.split()
            k = int(k) % len(lights)
            if way == "R":
                k = len(lights) - k
            lights = lights[k:] + lights[:k]
    return "".join(lights)
