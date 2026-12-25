"""파이썬 오류를 처음 배우는 사람이 읽을 수 있는 말로 바꾼다.

왜 그런지 한 문장, 고치는 법 한 가지. 몇 째 줄인지는 화면이 따로 보여 준다.
글 속의 `코드`는 화면에서 코드 글자로 보인다.
"""
import ast
import builtins
import difflib
import re

SEEDS = ("berry", "wheat", "carrot", "pumpkin", "grape", "sunflower")
KEYWORDS = ("while", "for", "if", "elif", "else", "def", "return", "break", "continue", "in", "and", "or", "not", "import")
CLOSE = {"(": ")", "[": "]", "{": "}"}
OTHER_LANGUAGES = {"true": "True", "false": "False", "none": "None", "null": "None"}

# 다른 섬에서 쓰던 말을 그대로 쓰는 일이 많다.
FARM = ("harvest", "goto", "plant", "wait", "ripe", "ripe_list", "prices")
TOWN = ("orders", "pick", "give", "step", "paths")


def stuck(names):
    example = "`harvest()`나 `wait(1)`" if "harvest" in names else f"`{names[0]}()`"
    return f"명령 없이 계속 돌기만 해서 멈췄어요. 반복 안에 {example} 같은 명령을 넣어 주세요."


def bare_command(source, names):
    """괄호 없이 이름만 적은 명령의 (줄, 설명). 없으면 None"""
    for each in ast.walk(ast.parse(source)):
        if isinstance(each, ast.Expr) and isinstance(each.value, ast.Name) and each.value.id in names:
            name = each.value.id
            return each.lineno, f"`{name}`라고 이름만 적으면 토리가 움직이지 않아요. 뒤에 괄호를 붙여 `{name}()`로 고쳐 주세요."
    return None


def syntax(error):
    text, line = error.msg or "", (error.text or "").strip()
    if isinstance(error, TabError):
        return "탭과 띄어쓰기가 섞여 있어요. 줄 앞을 지우고 띄어쓰기 4칸으로 맞춰 주세요."
    if isinstance(error, IndentationError):
        return _indent(text)
    if line.startswith("else if"):
        return "파이썬에는 `else if`가 없어요. `elif`로 바꿔 주세요."
    if "expected ':'" in text:
        return "줄 끝에 콜론이 빠졌어요. 맨 뒤에 `:`를 붙여 주세요."
    if "was never closed" in text:
        opened = text[1:2]
        return f"여기서 연 괄호가 안 닫혔어요. 짝이 되는 `{CLOSE.get(opened, ')')}`를 넣어 주세요."
    if "unmatched" in text:
        return "닫는 괄호가 하나 더 많아요. 짝이 없는 괄호를 지워 주세요."
    if "does not match" in text:
        return "여는 괄호와 닫는 괄호의 모양이 달라요. `(`는 `)`로, `[`는 `]`로 닫아 주세요."
    if "unterminated" in text:
        return "따옴표가 안 닫혔어요. 글자가 끝나는 곳에 따옴표를 하나 더 넣어 주세요."
    if "invalid character" in text or "invalid non-printable" in text:
        return "파이썬이 모르는 기호가 있어요. 영어 자판으로 바꿔서 그 기호를 다시 써 주세요."
    if "Maybe you meant '=='" in text:
        return "`=`는 값을 담을 때 써요. 같은지 물을 때는 `==`로 바꿔 주세요."
    if "Missing parentheses in call to 'print'" in text:
        return "`print`에 괄호가 없어요. `print(값)`처럼 괄호로 감싸 주세요."
    if "outside function" in text:
        return "`return`이 함수 밖에 있어요. `def` 아래에 들여 쓰거나 지워 주세요."
    if "outside loop" in text or "not properly in loop" in text:
        return "`break`나 `continue`가 반복 밖에 있어요. `while`이나 `for` 아래로 들여 써 주세요."
    if "invalid decimal literal" in text:
        return "숫자 바로 뒤에 글자가 붙어 있어요. 이름은 숫자로 시작할 수 없으니 글자로 시작하게 바꿔 주세요."
    if line.endswith(("++", "--")):
        return "파이썬에는 `++`와 `--`가 없어요. `x += 1`처럼 써 주세요."
    if "forgot a comma" in text:
        return "값과 값 사이에 쉼표가 빠졌어요. `goto(1, 0)`처럼 쉼표로 나눠 주세요."
    if line.startswith("def ") and "expected '('" in text:
        return "함수 이름 뒤에 괄호가 없어요. `def work():`처럼 괄호를 붙여 주세요."
    typo = _keyword_typo(text, line)
    if typo:
        return f"`{typo[0]}`는 파이썬이 모르는 말이에요. `{typo[1]}`로 고쳐 주세요."
    return "파이썬이 이 줄을 읽지 못했어요. 빠진 기호가 있는지, 도감의 예시와 나란히 놓고 비교해 주세요."


def _indent(text):
    if "expected an indented block" in text:
        found = re.search(r"on line (\d+)", text)
        above = f"{found.group(1)}째 줄" if found else "윗줄"
        return f"{above}이 `:`로 끝나서, 그 아래에는 안쪽으로 들어간 줄이 있어야 해요. 띄어쓰기 4칸을 넣어 주세요."
    if "unexpected indent" in text:
        return "이 줄이 윗줄보다 안쪽에 있어요. 줄 앞의 띄어쓰기를 지워 윗줄과 맞춰 주세요."
    return "이 줄의 시작 위치가 위의 어느 줄과도 안 맞아요. 같은 묶음인 줄과 띄어쓰기 수를 똑같이 맞춰 주세요."


def _keyword_typo(text, line):
    """파이썬이 알려 준 것을 먼저 쓰고, 없으면 첫 낱말을 본다."""
    word = re.match(r"[A-Za-z]+", line)
    if not word:
        return None
    meant = re.search(r"[Dd]id you mean '(\w+)'", text)
    if meant:
        words = re.findall(r"[A-Za-z]+", line)
        wrong = difflib.get_close_matches(meant.group(1), [w for w in words if w != meant.group(1)], 1, 0.3)
        return (wrong[0], meant.group(1)) if wrong else None
    if word.group() in KEYWORDS:
        return None
    # fro처럼 짧은 말은 글자 순서만 바뀌어도 비슷한 정도가 낮게 나온다.
    swapped = [each for each in KEYWORDS if sorted(each) == sorted(word.group().lower())]
    close = swapped or difflib.get_close_matches(word.group().lower(), KEYWORDS, 1, 0.7)
    return (word.group(), close[0]) if close else None


def runtime(error, names):
    if isinstance(error, UnboundLocalError):
        name = getattr(error, "name", None) or _quoted(error) or "변수"
        return f"함수 안에서 바깥에 있는 `{name}` 값을 바꾸려고 했어요. 함수 첫 줄에 `global {name}`이라고 적어 주세요."
    if isinstance(error, NameError):
        return _name(error, names)
    if isinstance(error, ZeroDivisionError):
        return "0으로 나누려고 했어요. 나누기 전에 0이 아닌지 `if`로 확인해 주세요."
    if isinstance(error, IndexError):
        if "empty" in str(error):
            return "빈 목록에서 꺼내려고 했어요. `if`로 목록에 든 것이 있는지 먼저 확인해 주세요."
        return "목록에 없는 번호를 썼어요. 번호는 0부터라서 마지막은 `len(목록) - 1`이에요."
    if isinstance(error, KeyError):
        return f"표에 `{error}`라는 이름이 없어요. 철자를 확인해 주세요."
    if isinstance(error, RecursionError):
        return "함수가 자기 자신을 끝없이 불렀어요. 되풀이하려면 함수 대신 `while`을 써 주세요."
    if isinstance(error, (MemoryError, OverflowError)):
        return "너무 큰 값을 만들려고 했어요. 숫자나 목록의 크기를 줄여 주세요."
    if isinstance(error, ImportError):
        return "섬에서는 쓸 수 없는 모듈이에요. 그 `import` 줄을 지워 주세요."
    if isinstance(error, SystemExit):
        return "코드가 스스로 끝내 버렸어요. `exit()`를 지워 주세요."
    if isinstance(error, NoInput):
        return "섬에서는 `input()`을 쓰지 않아요. 그 자리에 값을 바로 적어 주세요."
    if isinstance(error, AttributeError):
        return _attribute(error)
    if isinstance(error, TypeError):
        return _type(str(error))
    if isinstance(error, ValueError):
        return _value(str(error), names)
    return "이 줄을 하다가 문제가 생겼어요. 이 줄을 잠시 지우고 다시 적용해 주세요."


def _name(error, names):
    name = getattr(error, "name", None) or _quoted(error) or "?"
    if name in OTHER_LANGUAGES:
        return f"파이썬에서는 첫 글자를 크게 써요. `{name}`를 `{OTHER_LANGUAGES[name]}`로 바꿔 주세요."
    if name in SEEDS:
        return f"씨앗 이름은 글자라서 따옴표가 필요해요. `\"{name}\"`로 바꿔 주세요."
    if "orders" in names and len(name) == 1 and name.isupper():
        return f"집 이름은 글자라서 따옴표가 필요해요. `\"{name}\"`로 바꿔 주세요."
    if "step" in names and name == "goto":
        return "이 섬에서는 한 칸씩 걸어요. `goto()` 대신 `step(1, 0)`처럼 옆 칸의 번호를 넣어 주세요."
    if "step" in names and name in FARM or "harvest" in names and name in TOWN:
        return f"`{name}()`는 다른 섬에서 쓰는 명령이에요. 이 섬에서 쓰는 명령을 도감에서 찾아 바꿔 주세요."
    close = _close_name(name, names)
    if close:
        return f"`{name}`라는 이름을 몰라요. `{close}`로 고쳐 주세요."
    if len(name) <= 2:
        return f"`{name}`에 아직 값이 없어요. 되풀이하는 줄보다 위에 `{name} = 0`처럼 값을 먼저 담아 주세요."
    return f"`{name}`라는 이름을 몰라요. 철자가 맞다면, 쓰기 전에 `{name} = 0`처럼 값을 먼저 담아 주세요."


def _close_name(name, names):
    """i나 n처럼 짧은 이름은 오타가 아니라 값을 안 담은 것이다. 파이썬에 원래 있는 이름은 많이 닮았을 때만 권한다."""
    if len(name) <= 2:
        return None
    for each in difflib.get_close_matches(name, [each for each in names if each != name], 5, 0.6):
        if not hasattr(builtins, each) or sorted(each) == sorted(name) or difflib.SequenceMatcher(None, name, each).ratio() >= 0.75:
            return each
    return None


def _attribute(error):
    name, owner = getattr(error, "name", None), getattr(error, "obj", None)
    if callable(owner) and getattr(owner, "__name__", None) and name in ("get", "keys", "values", "items"):
        return f"`{owner.__name__}`는 명령이라 바로 `.{name}`을 쓸 수 없어요. 먼저 `table = {owner.__name__}()`로 담고 `table.{name}`이라고 써 주세요."
    if isinstance(owner, list) and name in ("add", "push"):
        return f"목록에는 `.{name}()`가 없어요. `.append()`로 바꿔 주세요."
    if "NoneType" in str(error):
        return "점(`.`) 앞의 값이 비어 있어요. 그 값을 담는 줄을 확인해 주세요."
    return "이 값에는 점(`.`) 뒤에 쓴 기능이 없어요. 그 이름의 철자를 확인해 주세요."


def _type(text):
    if "positional argument" in text or "keyword argument" in text:
        return "괄호 안에 넣은 값의 개수가 안 맞아요. `def` 줄이나 도감에서 몇 개가 필요한지 확인해 주세요."
    if "function" in text and ("not iterable" in text or "not subscriptable" in text or "has no len" in text or "not supported" in text or "unsupported" in text):
        return "명령 이름만 쓰고 부르지 않았어요. 이름 뒤에 `()`를 붙여 주세요."
    if "not callable" in text:
        return "값 뒤에 괄호가 붙어 있어요. `width`나 `seeds` 같은 값은 괄호를 떼고, 목록에서 꺼낼 때는 `[ ]`를 써 주세요."
    if "'int' object is not iterable" in text:
        return "`for`는 숫자 하나로는 되풀이할 수 없어요. `range(숫자)`로 바꿔 주세요."
    if "NoneType" in text:
        return "아무 값도 없는 것을 쓰려고 했어요. 함수라면 `return`으로 값을 돌려주는지 확인해 주세요."
    if "cannot be interpreted as an integer" in text or "indices must be integers" in text:
        return "정수가 있어야 할 자리에 다른 값이 있어요. 나눗셈을 했다면 `/`를 `//`로 바꿔 주세요."
    if "concatenate" in text or "unsupported operand" in text:
        return "숫자와 글자처럼 서로 다른 값을 함께 계산했어요. 보여 주기만 할 때는 `print(\"코인\", 3)`처럼 쉼표로 나눠 주세요."
    if "not supported between" in text:
        return "숫자와 글자처럼 서로 다른 값의 크기를 비교했어요. 양쪽을 같은 종류로 맞춰 주세요."
    return "여기에 맞지 않는 종류의 값을 넣었어요. 숫자 자리에 글자나 목록을 넣지 않았는지 확인해 주세요."


def _value(text, names):
    if "unpack" in text and "orders" in names:
        return "꺼낸 값의 개수와 이름의 개수가 달라요. 소포를 꺼낼 때는 `for number, home, price, weight in orders():`처럼 이름 네 개를 써 주세요."
    if "unpack" in text:
        return "꺼낸 값의 개수와 이름의 개수가 달라요. 칸을 꺼낼 때는 `for x, y in ripe_list():`처럼 이름 두 개를 써 주세요."
    if "invalid literal for int" in text or "could not convert" in text:
        return "숫자가 아닌 글자를 숫자로 바꾸려고 했어요. 괄호 안의 값을 확인해 주세요."
    if "empty" in text or "at least one" in text:
        return "빈 목록에서는 가장 큰 것이나 작은 것을 찾을 수 없어요. `if`로 든 것이 있는지 먼저 확인해 주세요."
    if "not in list" in text:
        return "목록에 없는 값을 찾거나 지우려고 했어요. `if 값 in 목록:`으로 먼저 확인해 주세요."
    return "값의 모양이 맞지 않아요. 괄호 안에 넣은 값을 확인해 주세요."


def _quoted(error):
    found = re.search(r"'(\w+)'", str(error))
    return found and found.group(1)


class NoInput(RuntimeError):
    pass
