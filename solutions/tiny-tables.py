import operator

OPS = {"=": operator.eq, "!=": operator.ne, "<": operator.lt, "<=": operator.le, ">": operator.gt, ">=": operator.ge}


class Tables:
    def __init__(self):
        self.tables = {}

    def _table(self, name):
        if name not in self.tables:
            raise ValueError(f"no table {name}")
        return self.tables[name]

    def _spot(self, table, column):
        if column not in table["spots"]:
            raise ValueError(f"no column {column}")
        return table["spots"][column]

    def create(self, table, columns):
        self.tables[table] = {"spots": {c: i for i, c in enumerate(columns)}, "rows": [], "indexes": {}}

    def insert(self, table, row):
        t = self._table(table)
        if len(row) != len(t["spots"]):
            raise ValueError("wrong number of values")
        row = list(row)
        t["rows"].append(row)
        for spot, index in t["indexes"].items():
            index.setdefault(row[spot], []).append(row)

    def add_index(self, table, column):
        t = self._table(table)
        spot = self._spot(t, column)
        index = {}
        for row in t["rows"]:
            index.setdefault(row[spot], []).append(row)
        t["indexes"][spot] = index

    def select(self, table, columns, where=(), order_by=(), limit=None):
        t = self._table(table)
        wanted = [self._spot(t, c) for c in columns]
        tests = [(self._spot(t, c), op, value) for c, op, value in where]
        sorts = [(self._spot(t, c), direction) for c, direction in order_by]
        rows = t["rows"]
        for spot, op, value in tests:
            if op == "=" and spot in t["indexes"]:
                rows = t["indexes"][spot].get(value, [])
                break
        rows = [r for r in rows if all(OPS[op](r[spot], value) for spot, op, value in tests)]
        for spot, direction in reversed(sorts):
            rows.sort(key=lambda r: r[spot], reverse=direction == "desc")
        return [[r[i] for i in wanted] for r in rows[:limit]]
