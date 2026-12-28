"""플레이어의 답안을 작은 입력으로 돌리며 줄마다 변수의 모양을 남긴다. 채점(judge.py)과는 따로 돈다."""
import ast
import json
import operator
import reprlib
import sys
import time
from collections import Counter, OrderedDict, defaultdict, deque

STEPS = 600
EVENTS = 60_000
SECONDS = 4
CHARS = 600_000
ROWS, COLS, ITEMS = 24, 24, 48
# 한 단계에 보일 출력
PRINTED, LINES = 400, 10
FILE = "<my code>"
UNKNOWN = object()

PLAIN = (int, float, str, bool, type(None))
LISTS = (list, tuple)
TABLES = (dict, defaultdict, OrderedDict, Counter)
SETS = (set, frozenset)
MATH = {
    ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.FloorDiv: operator.floordiv, ast.Mod: operator.mod,
    ast.Eq: operator.eq, ast.NotEq: operator.ne, ast.Lt: operator.lt, ast.LtE: operator.le, ast.Gt: operator.gt, ast.GtE: operator.ge
}

_short = reprlib.Repr()
_short.maxstring = _short.maxother = _short.maxlong = 40
_short.maxlist = _short.maxtuple = _short.maxdict = _short.maxset = _short.maxfrozenset = _short.maxdeque = 8
# 플레이어가 만든 클래스의 __repr__은 부르지 않는다.
_short.repr_instance = lambda value, level: f"<{type(value).__name__}>"


class Stop(BaseException):
    pass


def text(value):
    return _short.repr(value)


def shape(value, square):
    """값을 그릴 모양. square는 두 번 이어 번호를 붙인 이름인지, 곧 글자 목록을 지도처럼 쓰는지."""
    kind = type(value)
    if kind in LISTS:
        rows = value[:ROWS]
        if value and all(type(row) is list or (square and type(row) in (str, tuple)) for row in rows):
            return {"as": "grid", "rows": [[text(each) if type(row) is not str else each for each in row[:COLS]] for row in rows],
                    "size": [len(value), max(len(row) for row in rows)]}
        return {"as": "row", "items": [text(each) for each in value[:ITEMS]], "size": len(value)}
    if kind is deque:
        return {"as": "queue", "items": [text(each) for each, _ in zip(value, range(ITEMS))], "size": len(value)}
    if kind in TABLES:
        return {"as": "table", "items": [[text(key), text(each)] for (key, each), _ in zip(value.items(), range(ITEMS))], "size": len(value)}
    if kind in SETS:
        try:
            items = sorted(value)
        except TypeError:
            items = value
        return {"as": "set", "items": [text(each) for each, _ in zip(items, range(ITEMS))], "size": len(value)}
    return {"as": "text", "text": text(value)}


class Printed:
    """print가 쓴 글을 다음 단계까지 모은다. 길면 앞부분만 둔다."""

    def __init__(self):
        self.kept, self.cut = "", False

    def write(self, made):
        kept = self.kept + made[:PRINTED + 1]
        short = "\n".join(kept[:PRINTED].split("\n")[:LINES])
        # 마지막 줄바꿈은 줄 수에 넣지 않는다.
        self.cut = self.cut or len(short.rstrip("\n")) < len(kept.rstrip("\n"))
        self.kept = short if self.cut else kept

    def flush(self):
        pass

    def take(self):
        made = {"out": self.kept, **({"outCut": True} if self.cut else {})} if self.kept else {}
        self.kept, self.cut = "", False
        return made

    def print(self, *values, sep=" ", end="\n", file=None, flush=False):
        print(*values, sep=sep, end=end, file=self)


class Look:
    """한 줄이 실제로 읽거나 쓰는 칸을, 플레이어 코드를 다시 부르지 않고 찾는다. 모르는 식을 만나면 그 뒤는 짚지 않는다."""

    def __init__(self, env):
        self.env, self.spots, self.missed = env, [], None

    def value(self, node):
        if isinstance(node, ast.Constant):
            return node.value
        if isinstance(node, ast.Name):
            return self.env.get(node.id, UNKNOWN)
        if isinstance(node, ast.Tuple):
            parts = [self.value(each) for each in node.elts]
            return UNKNOWN if UNKNOWN in map(_known, parts) else tuple(parts)
        if isinstance(node, ast.UnaryOp):
            value = self.value(node.operand)
            if value is UNKNOWN or type(value) not in PLAIN and type(value) not in LISTS:
                return UNKNOWN
            if isinstance(node.op, ast.Not):
                return not value
            return -value if isinstance(node.op, ast.USub) and type(value) in (int, float) else UNKNOWN
        if isinstance(node, ast.BinOp):
            left, right = self.value(node.left), self.value(node.right)
            act = MATH.get(type(node.op))
            return act(left, right) if act and type(left) is int and type(right) is int and (right or not isinstance(node.op, (ast.FloorDiv, ast.Mod))) else UNKNOWN
        if isinstance(node, ast.Compare):
            return self.compare(node)
        if isinstance(node, ast.BoolOp):
            stop = isinstance(node.op, ast.Or)
            for each in node.values:
                value = self.value(each)
                if type(value) not in PLAIN:
                    return UNKNOWN
                if bool(value) is stop:
                    return value
            return value
        if isinstance(node, ast.Subscript):
            return self.item(node)
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == "len" and "len" not in self.env and len(node.args) == 1:
            value = self.value(node.args[0])
            return len(value) if type(value) in (str, deque, *LISTS, *TABLES, *SETS) else UNKNOWN
        return UNKNOWN

    def compare(self, node):
        left = self.value(node.left)
        for act, side in zip(node.ops, node.comparators):
            right = self.value(side)
            if left is UNKNOWN or right is UNKNOWN:
                return UNKNOWN
            if isinstance(act, (ast.In, ast.NotIn)):
                if type(right) not in (*TABLES, *SETS) or not _plain(left):
                    return UNKNOWN
                if isinstance(side, ast.Name):
                    self.spots.append([side.id, text(left)])
                good = (left in right) is isinstance(act, ast.In)
            elif type(act) in MATH and type(left) in PLAIN and type(right) in PLAIN:
                try:
                    good = MATH[type(act)](left, right)
                except TypeError:
                    return UNKNOWN
            else:
                return UNKNOWN
            if not good:
                return False
            left = right
        return True

    def item(self, node):
        chain = []
        while isinstance(node, ast.Subscript):
            chain.append(node.slice)
            node = node.value
        if not isinstance(node, ast.Name):
            return UNKNOWN
        value, path = self.env.get(node.id, UNKNOWN), []
        for part in reversed(chain):
            key = self.value(part)
            if type(value) in (str, deque, *LISTS) and type(key) in (int, bool) and -len(value) <= key < len(value):
                path.append(key % len(value))
                value = value[key]
            elif type(value) in (str, deque, *LISTS) and type(key) is int:
                self.missed = self.missed or {"name": node.id, "path": path[:], "at": key if abs(key) < 10**9 else text(key), "size": len(value)}
                value = UNKNOWN
                break
            elif type(value) in TABLES and _plain(key):
                path.append(text(key))
                value = dict.get(value, key, UNKNOWN)
            else:
                value = UNKNOWN
                break
        if path:
            self.spots.append([node.id, *path[:2]])
        return value

    def visit(self, node):
        if isinstance(node, (ast.Lambda, ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            return
        if isinstance(node, (ast.BoolOp, ast.Compare, ast.Subscript)):
            self.value(node)
        elif isinstance(node, ast.IfExp):
            good = self.value(node.test)
            if type(good) in PLAIN:
                self.visit(node.body if good else node.orelse)
        elif isinstance(node, ast.Assign):
            # 파이썬은 오른쪽을 먼저 읽는다.
            for each in (node.value, *node.targets):
                self.visit(each)
        else:
            for each in ast.iter_child_nodes(node):
                self.visit(each)


def _known(value):
    return UNKNOWN if value is UNKNOWN else None


def _plain(value):
    return type(value) in PLAIN or type(value) is tuple and all(map(_plain, value))


class Code:
    """답안을 읽어 줄마다 볼 식과, 그림을 고를 때 쓸 이름을 모은다."""

    def __init__(self, tree):
        self.heads, self.first, self.square, self.packed = {}, {}, set(), set()
        inner, outer = set(), set()
        for node in ast.walk(tree):
            if isinstance(node, ast.stmt):
                self._statement(node)
            if isinstance(node, ast.Subscript) and isinstance(node.value, ast.Subscript) and isinstance(node.value.value, ast.Name):
                self.square.add(node.value.value.id)
            if isinstance(node, ast.comprehension):
                inner.update(id(each) for each in ast.walk(node.target))
        names = [node for node in ast.walk(tree) if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Store)]
        outer.update(node.id for node in names if id(node) not in inner)
        outer.update(node.arg for node in ast.walk(tree) if isinstance(node, ast.arg))
        # 한 줄 안에서만 쓰는 이름은 단계마다 깜빡여 알아보기 어렵다.
        self.hidden = {node.id for node in names if id(node) in inner} - outer

    def _statement(self, node):
        body = getattr(node, "body", None)
        last = max(node.lineno, body[0].lineno - 1) if isinstance(body, list) and body else node.end_lineno
        if isinstance(node, (ast.For, ast.AsyncFor)):
            heads = [node.iter]
        elif isinstance(node, (ast.While, ast.If)):
            heads = [node.test]
        elif isinstance(body, list):
            heads = []
        else:
            heads = [node]
        for line in range(node.lineno, last + 1):
            self.first.setdefault(line, node.lineno)
        self.heads.setdefault(node.lineno, []).extend(heads)
        if any(isinstance(each, ast.comprehension) for head in heads for each in ast.walk(head)):
            self.packed.add(node.lineno)

    def look(self, line, env):
        """줄이 가리키는 칸들과, 목록 밖을 가리킨 자리"""
        look = Look(env)
        for head in self.heads.get(line, ()):
            look.visit(head)
        return [spot for i, spot in enumerate(look.spots) if spot not in look.spots[:i]], look.missed


class Tracer:
    most = STEPS

    def __init__(self, code, printed, emit):
        self.code, self.printed, self.emit = code, printed, emit
        self.now = {}
        self.pool, self.known = 0, {}
        self.last = None
        self.steps = self.events = self.chars = 0
        self.began = time.perf_counter()
        self.reason = None
        self.failed = None

    def halt(self, reason):
        self.reason = reason
        raise Stop

    def env(self, frame):
        """이 함수에서 볼 수 있는 이름. 함수, 모듈, 클래스는 뺀다."""
        used = frame.f_code.co_names
        found = {name: frame.f_globals[name] for name in used if name in frame.f_globals and name not in ("print", "__builtins__")}
        found.update(frame.f_locals)
        return {name: value for name, value in found.items() if name not in self.code.hidden and not name.startswith(".") and not callable(value) and type(value).__name__ != "module"}

    def depth(self, frame):
        deep = 0
        while (frame := frame.f_back) and frame.f_code.co_filename == FILE:
            deep += 1
        return deep

    def step(self, frame, line, spots, more=None):
        fresh, values = [], []
        for name, value in self.env(frame).items():
            made = json.dumps(shape(value, name in self.code.square), ensure_ascii=False)
            if made not in self.known:
                self.known[made] = self.pool
                self.pool += 1
                self.chars += len(made)
                fresh.append(json.loads(made))
            values.append([name, self.known[made]])
        now = (id(frame), line, tuple(map(tuple, values)))
        # 여러 줄에 걸친 한 문장은 줄을 오가도 한 단계로 본다.
        if now == self.last and not more and not self.printed.kept:
            return
        self.last = now
        more = {**(more or {}), **self.printed.take()}
        self.chars += len(more.get("out", ""))
        self.steps += 1
        full = "steps" if self.steps >= self.most else "size" if self.chars > CHARS else None
        # 답안의 except가 Stop을 삼키면 끝났다는 말이 오지 않으므로, 마지막 단계에 까닭을 함께 적는다.
        if full:
            more["full"] = full
        self.emit(json.dumps({"line": line, "in": frame.f_code.co_name, "deep": self.depth(frame), "fresh": fresh, "values": values, "spots": spots, **more}, ensure_ascii=False))
        if full:
            self.halt(full)

    def skips(self, code):
        return code.co_name.startswith("<")

    def __call__(self, frame, event, arg):
        code = frame.f_code
        if code.co_filename != FILE or self.skips(code):
            return None
        if event == "call":
            self.now[id(frame)] = None
            self.step(frame, code.co_firstlineno, [], {"kind": "call"})
            return self
        self.events += 1
        if self.events > EVENTS or time.perf_counter() - self.began > SECONDS:
            self.halt("time")
        before = self.now.get(id(frame))
        if event == "line":
            line = self.code.first.get(frame.f_lineno, frame.f_lineno)
            self.failed = None
            # 한 줄에서 목록을 만드는 동안은 같은 줄이 되풀이된다. 다 만든 뒤에 한 단계로 보인다.
            if before and before[0] == line and line in self.code.packed:
                return self
            if before:
                self.step(frame, *before[:2], before[3])
            self.now[id(frame)] = (line, *self.code.look(line, self.env(frame)), None)
        elif event == "return" and before:
            self.now.pop(id(frame), None)
            self.step(frame, *before[:2], before[3] if self.failed is frame else {"kind": "return", "gives": text(arg)})
        elif event == "exception":
            self.failed = frame
            # 다른 함수에서 올라온 오류나 pop처럼 번호와 상관없는 오류는 뺀다.
            if before and before[2] and arg[0] is IndexError and not arg[2].tb_next and str(arg[1]).endswith("index out of range") and "pop" not in str(arg[1]):
                self.now[id(frame)] = (*before[:3], {"miss": before[2]})
        return self


def trace(source, function, args, emit):
    """단계마다 emit(JSON)을 부르고, 끝난 까닭을 JSON으로 돌려준다. 바깥은 오래 걸리면 Worker를 끝낸다."""
    import explain

    def end(kind, **more):
        return json.dumps({"end": kind, **more}, ensure_ascii=False)

    try:
        tree = ast.parse(source)
        code = compile(source, FILE, "exec")
    except SyntaxError as error:
        return end("error", line=error.lineno, message=explain.syntax(error))
    printed = Printed()
    tracer = Tracer(Code(tree), printed, emit)
    space = {"__name__": "solution", "print": printed.print}
    try:
        exec(code, space)
        solve = space.get(function)
        if not callable(solve):
            return end("error", line=None, message=f"{function} 함수를 찾지 못했어요. 이름을 바꾸지 않았는지 봐 주세요.")
        sys.settrace(tracer)
        try:
            got = solve(*json.loads(args))
        finally:
            sys.settrace(None)
        if tracer.reason:
            return end(tracer.reason)
        return end("done", gives=text(got), value=got if _simple(got) else None)
    except Stop:
        return end(tracer.reason)
    except BaseException as error:
        if tracer.reason:
            return end(tracer.reason)
        line, at = None, error.__traceback__
        while at:
            if at.tb_frame.f_code.co_filename == FILE:
                line = at.tb_lineno
            at = at.tb_next
        return end("error", line=line, message=explain.runtime(error, list(space)))


def _simple(value):
    return type(value) in PLAIN and value == value and value not in (float("inf"), float("-inf")) or type(value) in LISTS and len(value) < 200 and all(map(_simple, value))
