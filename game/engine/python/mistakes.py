"""맞지 않은 답을 흔한 오답과 견주어 어떤 실수인지 알아본다. 코드의 모양이 아니라 작은 입력에서 낸 답으로 본다.

모든 입력에서 오답 파일과 같은 답을 낼 때만, 또는 견주는 기호 하나만 바꾸면 모두 맞을 때만 안다고 한다. 나머지는 모른다고 한다.
"""
import ast
import copy
import json
import sys

import habits
from judge import _space

# 채점에 쓰는 것과 겹치지 않는 씨앗
SEEDS = range(2001, 2101)
# 오답과 정답이 갈리는 입력이 이보다 적으면 우연히 같을 수 있다.
APART = 3
# 코드를 바꾸면 끝나지 않을 수 있어 도는 줄의 수로 끊는다.
STEPS, ALL_STEPS = 20_000, 1_000_000
# 맞는 풀이가 이보다 많이 도는 입력은 무거워서 뺀다.
LIGHT = 2_000
EDGES = 12
TURNED = {ast.Lt: ast.LtE, ast.LtE: ast.Lt, ast.Gt: ast.GtE, ast.GtE: ast.Gt}


class TooLong(BaseException):
    pass


def read(source, verdict, statement, function, examples, files, known):
    """habits.read에 흔한 실수를 더한 것. known: 오답 파일마다의 이름표"""
    reading = json.loads(habits.read(source, "letter", verdict, statement))
    found = recognize(source, function, json.loads(examples), json.loads(files), json.loads(known)) if verdict in ("wrong", "error") else None
    if found:
        lines = [each["line"] for each in reading["labels"] if each["label"] == found["label"]]
        reading["labels"] = [{**found, "line": found["line"] or (lines[0] if lines else None)}]
    return json.dumps(reading)


def recognize(source, function, examples, files, known):
    try:
        tree = ast.parse(source)
    except (SyntaxError, ValueError):
        return None
    cases = _space(files["cases.py"], "cases")
    generator = _space(files["generate.py"], "generate")
    inputs = [each["args"] for each in examples] + generator["edge_cases"]() + [generator["generate"](seed, "small") for seed in SEEDS]
    call = cases["call"]
    good = ast.parse(files["solution.py"])
    inputs = [args for args in inputs if _run(good, function, call, [args], [LIGHT])]

    def known_answers(name):
        solve = _space(files[name], "answer")[function]
        return [_answer(call, solve, args) for args in inputs]

    right = known_answers("solution.py")
    left = [ALL_STEPS]
    mine = _run(tree, function, call, inputs, left)
    if mine is None or mine == right:
        return None
    same = []
    for i, label in enumerate(known, 1):
        theirs = known_answers(f"wrong_{i}.py")
        if mine == theirs and sum(a != b for a, b in zip(theirs, right)) >= APART:
            same.append((i, label))
    edges = [line for line, turned in _turned(tree) if _run(turned, function, call, inputs, left, right)]
    line = edges[0] if len(edges) == 1 else None
    if len(same) == 1:
        return {"label": same[0][1], "line": line, "wrong": same[0][0]}
    return {"label": "edge-missed", "line": line, "wrong": None} if edges else None


def _turned(tree):
    """견주는 기호 하나씩만 같은 값을 넣거나 뺀 코드"""
    spots = [(i, j) for i, node in enumerate(ast.walk(tree)) if isinstance(node, ast.Compare) for j, op in enumerate(node.ops) if type(op) in TURNED]
    for i, j in spots[:EDGES]:
        turned = copy.deepcopy(tree)
        node = list(ast.walk(turned))[i]
        node.ops[j] = TURNED[type(node.ops[j])]()
        yield node.lineno, turned


def _answer(call, solve, args):
    try:
        return repr(call(solve, args))
    except Exception as error:
        return type(error).__name__


def _run(tree, function, call, inputs, left, right=None):
    """입력마다의 답. 너무 오래 돌면 None. right를 주면 어긋나자마자 None으로 끝낸다. left[0]: 앞으로 돌아도 되는 줄의 수"""
    answers, steps = [], 0

    def watch(frame, event, arg):
        nonlocal steps
        steps += 1
        if steps > STEPS or steps > left[0]:
            raise TooLong
        return watch

    before = sys.gettrace()
    space = {"__name__": "solution", "print": lambda *a, **k: None}
    try:
        sys.settrace(watch)
        exec(compile(tree, "<my code>", "exec"), space)
        for i, args in enumerate(inputs):
            left[0] -= steps
            steps = 0
            answers.append(_answer(call, space[function], args))
            if right and answers[i] != right[i]:
                return None
        return answers
    except BaseException:
        return None
    finally:
        sys.settrace(before)
        left[0] -= steps
