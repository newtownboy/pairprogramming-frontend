# 낱말 하나를 놓을 때마다 남은 글을 다시 나눈다
def solution(text, width):
    lines, line = [], ""
    while text:
        words = text.split(" ")
        word = words[0]
        text = " ".join(words[1:])
        if line and len(line) + 1 + len(word) <= width:
            line += " " + word
            continue
        if line:
            lines.append(line)
        while len(word) > width:
            lines.append(word[:width])
            word = word[width:]
        line = word
    lines.append(line)
    return lines
