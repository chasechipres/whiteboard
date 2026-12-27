# Runs the user's code, then each test in a copy of its namespace.
# Results go back one at a time through report(json_string), so a run that
# is stopped for taking too long still shows the tests that finished.
import ast
import inspect
import io
import json
import sys
import traceback

MAX_SHOWN = 300


def _where(exc, files):
    for frame in reversed(traceback.extract_tb(exc.__traceback__)):
        if frame.filename in files:
            return frame
    return None


def _describe(exc, test_src=""):
    if isinstance(exc, AssertionError):
        frame = _where(exc, {"<test>"})
        line = ""
        if frame is not None and frame.lineno:
            lines = test_src.splitlines()
            if 0 < frame.lineno <= len(lines):
                line = lines[frame.lineno - 1].strip()
        detail = f": {exc}" if str(exc) else ""
        return f"Assertion failed{detail}" + (f" -> {line}" if line else "")
    frame = _where(exc, {"solution.py", "<input>"})
    whose = "input" if frame is not None and frame.filename == "<input>" else "code"
    where = f" (your {whose}, line {frame.lineno})" if frame is not None else ""
    return f"{type(exc).__name__}: {exc}{where}".replace("(<input>, line", "(your input, line")


def _show(value):
    try:
        text = repr(value)
    except Exception as exc:  # noqa: BLE001 - the user's own __repr__ can raise
        return f"<{type(value).__name__}, and its repr raised {type(exc).__name__}>"
    return text if len(text) <= MAX_SHOWN else text[:MAX_SHOWN] + "…"


class _Sides(ast.NodeTransformer):
    """Makes `assert a == b` note both values as it compares them. Each side still runs once, in the same order."""

    def __init__(self):
        self.inside = False

    def visit_Assert(self, node):
        self.inside = True
        node.test = self.visit(node.test)
        self.inside = False
        return node

    def visit_BoolOp(self, node):
        if self.inside and isinstance(node.op, ast.And):
            node.values = [self.visit(v) for v in node.values]
        return node

    def visit_Compare(self, node):
        if self.inside and len(node.ops) == 1 and isinstance(node.ops[0], (ast.Eq, ast.Is)):
            node.left = self._note("got", node.left, ast.Constant([node.left.lineno, node.left.col_offset]))
            node.comparators = [self._note("want", node.comparators[0])]
        return node

    def visit_UnaryOp(self, node):
        return node

    def _note(self, side, value, at=None):
        call = ast.Call(ast.Name("__note__", ast.Load()), [ast.Constant(side), value], [])
        if at is not None:
            call.args += [ast.Constant(at.value[0]), ast.Constant(at.value[1])]
        return ast.fix_missing_locations(ast.copy_location(call, value))


def _user_call(node, names):
    """The first call in this expression to a function the user wrote, like f(...) in [tuple(x) for x in f(...)]."""
    calls = [n for n in ast.walk(node) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in names]
    return calls[0] if calls else None


def _checked(stmt):
    """An earlier check still called something, which can matter (a cache read counts as a use), so show the call."""
    if not isinstance(stmt, ast.Assert):
        return stmt
    return stmt.test.left if isinstance(stmt.test, ast.Compare) else stmt.test


def _input(src, tree, line, col, ns, user_names):
    """What went in: the arguments of a function, or the steps up to and including the call on an object."""
    stmt = next((s for s in tree.body if s.lineno <= line <= s.end_lineno), None)
    if stmt is None:
        return None
    steps = [s for s in tree.body if s.lineno < stmt.lineno and not isinstance(s, ast.ClassDef)]
    side = None
    if isinstance(stmt, ast.Assert):
        pairs = [n for n in ast.walk(stmt) if isinstance(n, ast.Compare)]
        side = next((p.left for p in pairs if (p.left.lineno, p.left.col_offset) == (line, col)), None) or (pairs[0].left if pairs else stmt.test)
    call = _user_call(side, user_names) if side is not None else None
    if call is not None and not steps and not call.keywords and inspect.isfunction(ns.get(call.func.id)):
        args = [ast.get_source_segment(src, a) for a in call.args]
        if len(args) == 1:
            return args[0]
        try:
            params = list(inspect.signature(ns[call.func.id]).parameters)
        except (TypeError, ValueError):
            params = []
        if len(params) == len(args):
            return "\n".join(f"{p} = {a}" for p, a in zip(params, args))
        return ", ".join(args)
    lines = [ast.get_source_segment(src, _checked(s)) for s in steps]
    lines.append(ast.get_source_segment(src, side if side is not None else stmt))
    return "\n".join(lines)


def _run_test(test, ns, user_names):
    """Runs one test. Returns None when it passes, or what to show about the failure."""
    src = test["code"]
    local = dict(ns)
    seen = {}

    def note(side, value, line=None, col=None):
        if side == "got":
            seen.clear()
            seen["at"] = (line, col)
        seen[side] = value
        return value

    local["__note__"] = note
    try:
        exec(compile(_Sides().visit(ast.parse(src)), "<test>", "exec"), local)
        return None
    except BaseException as exc:  # noqa: BLE001 - report anything the user's code raises
        failure = {"error": _describe(exc, src)}
        frame = _where(exc, {"<test>"})
        try:
            if frame is None:
                return failure
            line, col = frame.lineno, None
            # What was noted last belongs to this failure only if it's on the line that failed.
            if isinstance(exc, AssertionError) and "want" in seen and seen["at"][0] == line:
                col = seen["at"][1]
                failure["expected"] = _show(seen["want"])
                failure["got"] = _show(seen["got"])
            failure["input"] = _input(src, ast.parse(src), line, col, ns, user_names)
        except Exception:  # noqa: BLE001 - the details are extra; the error above always shows
            pass
        return failure


def _load(user_code, report):
    """Runs the user's code. Returns its namespace, or None after reporting why it didn't run."""
    ns = {"__name__": "__main__"}
    try:
        exec(compile(user_code, "solution.py", "exec"), ns)
        return ns
    except BaseException as exc:  # noqa: BLE001
        report(json.dumps({"type": "compile", "error": _describe(exc)}))
        return None


def _capture(work, report):
    out = io.StringIO()
    real_stdout = sys.stdout
    sys.stdout = out
    try:
        work()
    finally:
        sys.stdout = real_stdout
        report(json.dumps({"type": "stdout", "text": out.getvalue()[-4000:]}))


def run_all(user_code, tests_json, report):
    def work():
        ns = _load(user_code, report)
        if ns is None:
            return
        user_names = {k for k, v in ns.items() if callable(v)}
        for test in json.loads(tests_json):
            failure = _run_test(test, ns, user_names)
            result = {"type": "test", "name": test["name"], "part": test["part"], "passed": failure is None}
            report(json.dumps({**result, **(failure or {})}))

    _capture(work, report)


def run_input(user_code, source, report):
    """Runs the lines the user typed after their code, and reports the value of the last one if it has one."""

    def work():
        ns = _load(user_code, report)
        if ns is None:
            return
        try:
            tree = ast.parse(source, "<input>")
            last = tree.body.pop() if tree.body and isinstance(tree.body[-1], ast.Expr) else None
            exec(compile(tree, "<input>", "exec"), ns)
            value = eval(compile(ast.Expression(last.value), "<input>", "eval"), ns) if last else None
            report(json.dumps({"type": "value", "value": _show(value) if last else None}))
        except BaseException as exc:  # noqa: BLE001
            report(json.dumps({"type": "input-error", "error": _describe(exc)}))

    _capture(work, report)
