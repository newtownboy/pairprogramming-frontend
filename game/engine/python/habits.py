"""코드에서 실수 이름표와 버릇을 뽑는다. 코드를 돌리지 않고 모양만 본다.

이름표는 확실할 때만 붙인다. 모르면 비워 둔다. 이름표의 글은 src/content/habits.ts에 있다.
"""
import ast
import builtins
import json
import re

import explain

COMMANDS = {
    "farm": (*explain.FARM, "width", "height", "seeds"),
    "town": (*explain.TOWN, "sign", "town", "river", "drift", "width", "height"),
    "letter": (),
}


def read(source, place, verdict, statement=""):
    """place: farm, town, letter. verdict: pass, wrong, slow, error, 섬에서 돌고 있으면 running. statement: 편지의 글"""
    try:
        code = Code(source, place, statement)
    except (SyntaxError, ValueError):
        return json.dumps({"labels": [], "habits": []})
    labels = []
    if verdict != "pass":
        for label, when, rule in RULES:
            line = rule(code) if verdict in when else None
            if line:
                labels.append({"label": label, "line": line})
    return json.dumps({"labels": labels, "habits": [name for name, used in HABITS if used(code)]})


class Code:
    def __init__(self, source, place, statement):
        self.source, self.place = source, place
        # 제한사항의 "이하"는 입력의 크기를 말하므로 뺀다.
        self.statement = statement.split("## 제한사항")[0]
        self.tree = ast.parse(source)
        self.nodes = list(ast.walk(self.tree))
        self.nodes.sort(key=lambda node: (getattr(node, "lineno", 0), getattr(node, "col_offset", 0)))
        self.commands = COMMANDS[place]

    def all(self, *kinds):
        return [node for node in self.nodes if isinstance(node, kinds)]

    def says(self, pattern):
        return re.search(pattern, self.statement) is not None

    def params(self):
        return {arg.arg for each in self.all(ast.FunctionDef) for arg in each.args.args}

    def given(self):
        """값을 담은 적이 있는 이름. `+=`만 한 것은 넣지 않는다."""
        added = {id(each.target) for each in self.all(ast.AugAssign)}
        names = {each.id for each in self.all(ast.Name) if isinstance(each.ctx, ast.Store) and id(each) not in added}
        names |= {each.arg for each in self.all(ast.arg)} | {each.name for each in self.all(ast.FunctionDef, ast.ClassDef)}
        return names | {(each.asname or each.name).split(".")[0] for each in self.all(ast.alias)}

    def unknown(self):
        known = self.given() | set(self.commands) | set(dir(builtins))
        return [each for each in self.all(ast.Name) if each.id not in known]


def _name(node):
    return node.id if isinstance(node, ast.Name) else None


def _same(a, b):
    return ast.dump(a) == ast.dump(b)


def _method(node, *names):
    """목록.append(값) 꼴이면 목록의 이름"""
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr in names:
        return ast.unparse(node.func.value)
    return None


def _cell(node):
    """표[r][c]나 표[r, c]면 표의 이름"""
    if not isinstance(node, ast.Subscript):
        return None
    if isinstance(node.value, ast.Subscript):
        return _name(node.value.value)
    return _name(node.value) if isinstance(node.slice, ast.Tuple) else None


def _loops(code):
    """(바깥 반복, 그 안의 반복)"""
    return [(outer, inner) for outer in code.all(ast.For, ast.While) for part in outer.body for inner in ast.walk(part) if isinstance(inner, ast.For)]


# --- 이름표 -------------------------------------------------------------

def no_start(code):
    added = {_name(each.target) for each in code.all(ast.AugAssign)}
    return next((each.lineno for each in code.unknown() if each.id in added), None)


def other_island(code):
    others = {*explain.FARM, *explain.TOWN} if code.commands else ()
    return next((each.lineno for each in code.unknown() if each.id in others), None)


def no_quotes(code):
    if code.place == "farm":
        return next((each.lineno for each in code.unknown() if each.id in explain.SEEDS), None)
    if code.place == "town":
        return next((each.lineno for each in code.unknown() if len(each.id) == 1 and each.id.isupper()), None)
    return None


def no_call(code):
    found = explain.bare_command(code.source, code.commands)
    return found and found[0]


def name_not_price(code):
    def prices(node):
        return isinstance(node, ast.Call) and _name(node.func) == "prices"
    tables = {_name(target) for each in code.all(ast.Assign) if prices(each.value) for target in each.targets}
    for each in code.all(ast.Call):
        if _name(each.func) in ("max", "min") and len(each.args) == 1 and not each.keywords and (prices(each.args[0]) or _name(each.args[0]) in tables - {None}):
            return each.lineno
    return None


def edge_missed(code):
    """글에는 "`t` 이하"인데 `< t`로 견줌"""
    for each in code.all(ast.Compare):
        for op, limit in zip(each.ops, each.comparators):
            word = {ast.Lt: "이하", ast.Gt: "이상"}.get(type(op))
            if word and _name(limit) in code.params() and code.says(rf"`{limit.id}`[가-힣]*\s*{word}"):
                return each.lineno
    return None


def one_way(code):
    if not code.says(r"서로(?! 다른)|양쪽"):
        return None
    joined = [(ast.unparse(each.func.value.value), ast.unparse(each.func.value.slice), ast.unparse(each.args[0]), each.lineno)
              for each in code.all(ast.Call) if _method(each, "append", "add") and isinstance(each.func.value, ast.Subscript) and each.args]
    pairs = {tuple(map(_name, each.target.elts)) for each in code.all(ast.For) if isinstance(each.target, ast.Tuple) and len(each.target.elts) == 2}
    for table, a, b, line in joined:
        if ((a, b) in pairs or (b, a) in pairs) and not any(each[:3] == (table, b, a) for each in joined):
            return line
    return None


def one_side(code):
    """높이의 차이를 부호가 있는 채로 견줌"""
    if not code.says("차이"):
        return None
    for each in code.all(ast.Compare):
        gap = each.left
        if isinstance(gap, ast.BinOp) and isinstance(gap.op, ast.Sub) and len(each.ops) == 1 and isinstance(each.ops[0], (ast.Lt, ast.LtE)):
            if _cell(gap.left) and _cell(gap.left) == _cell(gap.right):
                other = ast.unparse(ast.BinOp(gap.right, ast.Sub(), gap.left))
                if not any(ast.unparse(node) == other for node in code.all(ast.BinOp)):
                    return each.lineno
    return None


def cut_average(code):
    if not code.says("평균") or code.says(r"버린|버림|버리|내림"):
        return None
    return next((each.lineno for each in code.all(ast.BinOp) if isinstance(each.op, ast.FloorDiv) and isinstance(each.left, ast.Call) and _name(each.left.func) == "sum"), None)


def square_only(code):
    """칸의 수를 줄의 수로 대신 씀"""
    counts = {_name(target): each.value.args[0].id for each in code.all(ast.Assign) if isinstance(each.value, ast.Call) and _name(each.value.func) == "len"
              and each.value.args and _name(each.value.args[0]) in code.params() for target in each.targets}

    def size(loop):
        call = loop.iter if isinstance(loop, ast.For) else None
        if not (isinstance(call, ast.Call) and _name(call.func) == "range" and len(call.args) == 1):
            return None
        stop = call.args[0]
        if isinstance(stop, ast.Call) and _name(stop.func) == "len" and stop.args:
            return _name(stop.args[0])
        return counts.get(_name(stop))

    for outer, inner in _loops(code):
        board = size(outer)
        if board and board == size(inner) and any(ast.unparse(each) == f"{board}[{ast.unparse(outer.target)}][{ast.unparse(inner.target)}]" for each in ast.walk(inner)):
            if not re.search(rf"len\({board}\[|\*{board}\b", ast.unparse(code.tree)):
                return inner.lineno
    return None


def set_drops_twins(code):
    """있으면 빼고 없으면 넣는 집합. 같은 것이 둘이면 하나로 줄어든다."""
    sets = {_name(target) for each in code.all(ast.Assign) if ast.unparse(each.value) == "set()" for target in each.targets}
    for each in code.all(ast.If):
        if isinstance(each.test, ast.Compare) and isinstance(each.test.ops[0], ast.In) and _name(each.test.comparators[0]) in sets - {None}:
            box, thing = each.test.comparators[0].id, each.test.left
            out = any(_method(node, "remove", "discard") == box and _same(node.args[0], thing) for part in each.body for node in ast.walk(part))
            into = [node.lineno for part in each.orelse for node in ast.walk(part) if _method(node, "add") == box]
            if out and into:
                return into[0]
    return None


def late_mark(code):
    """큐에 넣을 때 표시하지 않고 꺼낼 때 표시함"""
    for loop in code.all(ast.While):
        inside = [node for part in loop.body for node in ast.walk(part)]
        queues = {_method(node, "popleft") for node in inside} | {_method(node, "pop") for node in inside if isinstance(node, ast.Call) and node.args}
        for around in [node for node in inside if isinstance(node, ast.For)]:
            here = [node for part in around.body for node in ast.walk(part)]
            puts = [node for node in here if _method(node, "append") in queues - {None}]
            for seen in _checked(here):
                if puts and not _marks(here, seen) and _marks(inside, seen):
                    return puts[0].lineno
    return None


def _checked(nodes):
    """가 본 곳인지 묻는 데 쓴 이름"""
    names = set()
    for each in nodes:
        if isinstance(each, ast.Compare) and isinstance(each.ops[0], ast.NotIn):
            names.add(_name(each.comparators[0]))
        elif isinstance(each, ast.Compare) and isinstance(each.ops[0], ast.Eq):
            names.add(_cell(each.left))
        elif isinstance(each, ast.UnaryOp) and isinstance(each.op, ast.Not):
            names.add(_cell(each.operand))
    return sorted(names - {None})


def _marks(nodes, seen):
    for each in nodes:
        if _method(each, "add", "append") == seen:
            return True
        if isinstance(each, ast.Subscript) and isinstance(each.ctx, ast.Store) and ast.unparse(each).startswith(f"{seen}["):
            return True
    return False


def stops_before_first(code):
    """거꾸로 도는 범위가 첫 번호를 빼먹음"""
    for each in code.all(ast.For):
        call = each.iter
        if not (isinstance(call, ast.Call) and _name(call.func) == "range" and len(call.args) == 3 and ast.unparse(call.args[2]) == "-1"):
            continue
        start, end, name = ast.unparse(call.args[0]), ast.unparse(call.args[1]), _name(each.target)
        # 앞 칸을 함께 보는 반복은 일부러 하나 일찍 멈춘 것이다.
        if name and not any(re.search(rf"\b{name} - 1\b", ast.unparse(part)) for part in each.body):
            if end == "0" and start.endswith("- 1") or end == "1" and not start.endswith("- 1"):
                return each.lineno
    return None


def shared_rows(code):
    writes = any(isinstance(each.ctx, ast.Store) and isinstance(each.value, ast.Subscript) for each in code.all(ast.Subscript))
    for each in code.all(ast.BinOp):
        if writes and isinstance(each.op, ast.Mult) and isinstance(each.left, ast.List) and len(each.left.elts) == 1:
            row = each.left.elts[0]
            if isinstance(row, (ast.List, ast.ListComp)) or isinstance(row, ast.BinOp) and isinstance(row.left, ast.List):
                return each.lineno
    return None


def search_again(code):
    """되풀이할 때마다 목록을 처음부터 다시 찾음"""
    lists = {_name(target) for each in code.all(ast.Assign) if isinstance(each.value, (ast.List, ast.ListComp)) or isinstance(each.value, ast.Call) and _name(each.value.func) in ("list", "sorted")
             for target in each.targets} - {None}
    for loop in code.all(ast.For, ast.While):
        for each in (node for part in loop.body for node in ast.walk(part)):
            if isinstance(each, ast.Compare) and isinstance(each.ops[0], (ast.In, ast.NotIn)) and _name(each.comparators[0]) in lists:
                return each.lineno
            if _method(each, "index", "count", "remove") in lists or _method(each, "pop", "insert") in lists and each.args and ast.unparse(each.args[0]) == "0":
                return each.lineno
            if isinstance(each, ast.For) and any(isinstance(node, ast.Break) for node in ast.walk(each)) and any(
                    isinstance(part, ast.If) and any(isinstance(node, ast.Eq) for node in ast.walk(part.test)) for part in each.body):
                return each.lineno
    return None


def returns_early(code):
    for each in code.all(ast.For):
        for i, part in enumerate(each.body):
            if isinstance(part, ast.Return) and i and not any(isinstance(node, ast.Continue) for above in each.body[:i] for node in ast.walk(above)):
                return part.lineno
    return None


BROKEN, ANY = ("error",), ("wrong", "slow", "error", "running")
RULES = [
    ("no-start", BROKEN, no_start),
    ("other-island", BROKEN, other_island),
    ("no-quotes", BROKEN, no_quotes),
    ("no-call", ("error", "running"), no_call),
    ("name-not-price", ("running",), name_not_price),
    ("shared-rows", ANY, shared_rows),
    ("returns-early", ("wrong",), returns_early),
    ("edge-missed", ("wrong",), edge_missed),
    ("one-way", ("wrong",), one_way),
    ("one-side", ("wrong",), one_side),
    ("cut-average", ("wrong",), cut_average),
    ("square-only", ("wrong", "error"), square_only),
    ("set-drops-twins", ("wrong",), set_drops_twins),
    ("stops-before-first", ("wrong",), stops_before_first),
    ("late-mark", ("slow",), late_mark),
    ("search-again", ("slow",), search_again),
]


# --- 버릇 ---------------------------------------------------------------

def _calls(*names):
    return lambda code: any((_name(each.func) or getattr(each.func, "attr", None)) in names for each in code.all(ast.Call))


HABITS = [
    ("nested-loop", lambda code: bool(_loops(code))),
    ("index-loop", lambda code: any(re.match(r"range\(len\(", ast.unparse(each.iter)) for each in code.all(ast.For))),
    ("dict", lambda code: bool(code.all(ast.Dict, ast.DictComp)) or _calls("dict", "defaultdict", "Counter")(code)),
    ("set", lambda code: bool(code.all(ast.Set, ast.SetComp)) or _calls("set")(code)),
    ("comprehension", lambda code: bool(code.all(ast.ListComp, ast.GeneratorExp))),
    ("sort", _calls("sorted", "sort")),
    ("queue", _calls("deque")),
    ("heap", _calls("heappush", "heapify")),
    # 편지의 solution은 처음부터 있던 것이라 세지 않는다.
    ("own-function", lambda code: any(each.name != "solution" for each in code.all(ast.FunctionDef))),
]
