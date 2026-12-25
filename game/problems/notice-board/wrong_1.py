def solution(text, width):
    lines, line = [], ""
    for word in text.split():
        if len(word) > width:
            if line:
                lines.append(line)
            lines += [word[i:i + width] for i in range(0, len(word), width)]
            line = ""
        elif not line:
            line = word
        elif len(line) + 1 + len(word) <= width:
            line += " " + word
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines
