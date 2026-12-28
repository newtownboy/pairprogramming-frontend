"""check.py가 잘못된 문제를 정말 걸러 내는지 확인한다. 실행: py -I test_check.py"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from cases import same_answer, time_limit  # noqa: E402
from check import MOCK_LEVELS, TYPES, check_problem, check_set, mock_errors, time_errors  # noqa: E402

GOOD = "def solution(numbers):\n    return sum(numbers)\n"
FILES = {
    "statement.md": "# 합 구하기\n\n수를 모두 더하세요.\n",
    "solution.py": GOOD,
    "slow.py": (
        "import time\n\ndef solution(numbers):\n"
        "    if len(numbers) > 100:\n        time.sleep(1.2)\n    return sum(numbers)\n"
    ),
    "wrong_1.py": "def solution(numbers):\n    return sum(numbers[1:])\n",
    "wrong_2.py": "def solution(numbers):\n    return max(numbers)\n",
    "generate.py": (
        "import random\n\n"
        "def generate(seed, size):\n"
        "    rng = random.Random(seed)\n"
        "    return [[rng.randrange(1, 9) for _ in range(5 if size == 'small' else 1000)]]\n\n"
        "def edge_cases():\n    return [[[3, 4]]]\n\n"
        "def check_input(numbers):\n    assert 1 <= len(numbers) <= 1000\n"
    ),
}
PUBLIC = {
    "id": "sample-sum", "version": 1, "title": "합 구하기", "function": "solution",
    "params": [{"name": "numbers", "type": "int[]"}], "returns": "int", "solve_minutes": 10,
    "examples": [{"args": [[1, 2]], "expected": 3, "explain": "1 + 2"},
                 {"args": [[5]], "expected": 5, "explain": "5"}],
}
HIDDEN = {
    "type": "grid", "purpose": "practice", "hints": ["개념", "접근", "예시"],
    "mistakes": {"wrong_1.py": "첫 수를 빠뜨림", "wrong_2.py": "가장 큰 수를 냄"},
}


class CheckTest(unittest.TestCase):
    def errors(self, files=None, public=None, hidden=None):
        with tempfile.TemporaryDirectory() as root:
            folder = Path(root) / "sample-sum"
            folder.mkdir()
            contents = {
                **FILES,
                "problem.json": json.dumps({**PUBLIC, **(public or {})}, ensure_ascii=False),
                "hidden.json": json.dumps({**HIDDEN, **(hidden or {})}, ensure_ascii=False),
                **(files or {}),
            }
            for name, text in contents.items():
                if text is not None:
                    (folder / name).write_text(text, encoding="utf-8")
            return check_problem(folder)["errors"]

    def assert_caught(self, word, **changes):
        found = self.errors(**changes)
        self.assertTrue(any(word in e for e in found), f"'{word}'가 없음: {found}")

    def test_정상_문제는_통과(self):
        self.assertEqual([], self.errors())

    def test_파일이_없으면_걸림(self):
        self.assert_caught("slow.py", files={"slow.py": None})

    def test_예시가_풀이와_다르면_걸림(self):
        self.assert_caught("예시 1", public={"examples": [
            {"args": [[1, 2]], "expected": 4, "explain": ""}, PUBLIC["examples"][1]]})

    def test_느린_풀이가_빠르면_걸림(self):
        self.assert_caught("느린 풀이가 제한 안에", files={"slow.py": GOOD})

    def test_느린_풀이의_답이_틀리면_걸림(self):
        self.assert_caught("느린 풀이의 답", files={"slow.py": FILES["wrong_1.py"]})

    def test_오답이_맞으면_걸림(self):
        self.assert_caught("wrong_2.py", files={"wrong_2.py": GOOD})

    def test_오답이_무작위_입력에서만_틀리면_걸림(self):
        code = "def solution(numbers):\n    return sum(numbers) + (len(numbers) == 5)\n"
        self.assert_caught("wrong_1.py", files={"wrong_1.py": code})

    def test_입력_조건을_벗어나면_걸림(self):
        code = FILES["generate.py"].replace("<= 1000\n", "<= 999\n")
        self.assert_caught("입력 조건", files={"generate.py": code})

    def test_같은_씨앗이_다른_입력을_내면_걸림(self):
        code = FILES["generate.py"].replace("random.Random(seed)", "random.Random()")
        self.assert_caught("씨앗", files={"generate.py": code})

    def test_답이_거의_같으면_걸림(self):
        code = FILES["generate.py"].replace("rng.randrange(1, 9)", "1")
        self.assert_caught("답이 한쪽", files={"generate.py": code})

    def test_설명에_유형이_보이면_걸림(self):
        self.assert_caught("유형", files={"statement.md": "# 합\n\n해시로 푸세요.\n"})

    def test_힌트가_공개_파일에_있으면_걸림(self):
        self.assert_caught("모르는 항목", public={"hints": ["개념"]})

    def test_인자_이름이_다르면_걸림(self):
        self.assert_caught("인자", files={"solution.py": "def solution(xs):\n    return sum(xs)\n"})

    def test_힌트가_세_단계가_아니면_걸림(self):
        self.assert_caught("힌트", hidden={"hints": ["개념"]})

    def test_구성이_모자라면_걸림(self):
        rows = [{"id": "a", "type": "grid", "purpose": "practice", "solve_minutes": 10}]
        self.assertTrue(any("grid" in e for e in check_set(rows)))

    def test_측정_문제끼리_풀이_시간이_다르면_걸림(self):
        rows = [{"id": p + str(i), "type": "grid", "purpose": p, "solve_minutes": m}
                for i, (p, m) in enumerate([("practice", 9), ("practice", 9), ("day0", 20), ("day7", 30)])]
        self.assertTrue(any("풀이 시간" in e for e in check_set(rows)))

    def test_모의고사_한_벌이_고르지_않으면_걸림(self):
        def mock(**changed):
            rows = [{"type": kind, "purpose": "mock", "set": 1, "level": level, "solve_minutes": 30}
                    for kind, level in zip(TYPES, MOCK_LEVELS)]
            rows[0].update(changed)
            return mock_errors(rows)

        self.assertEqual(mock(), [])
        for expected, changed in (("난이도", {"level": 3}), ("유형", {"type": TYPES[1]}),
                                  ("분", {"solve_minutes": 31}), ("번호", {"set": 3})):
            self.assertTrue(any(expected in e for e in mock(**changed)), expected)

    def test_빠른_기계에서는_배수로만_판정(self):
        # 좋은 풀이 5ms, 느린 풀이 0.6초(120배)
        self.assertTrue(time_errors(0.005, 0.005, 0.6))
        self.assertEqual([], time_errors(0.005, 0.005, 0.6, ci=True))

    def test_차이가_작으면_CI에서도_걸림(self):
        self.assertTrue(any("배" in e for e in time_errors(0.1, 0.1, 2.0, ci=True)))

    def test_답_비교와_제한(self):
        self.assertFalse(same_answer(True, 1))
        self.assertFalse(same_answer([1, 2], [1]))
        self.assertTrue(same_answer(["a", 1], ["a", 1]))
        self.assertEqual(1.0, time_limit(0.01))
        self.assertEqual(3.0, time_limit(0.3))


if __name__ == "__main__":
    unittest.main()
