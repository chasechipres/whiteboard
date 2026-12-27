import type { Problem } from "../types.ts";

const PEOPLE = `db = Tables()
db.create("staff", ["name", "team", "age"])
for row in [["ana", "web", 31], ["bo", "ops", 45], ["cy", "web", 28], ["di", "ops", 31]]:
    db.insert("staff", row)
`;

export const problem: Problem = {
  id: "tiny-tables",
  title: "Tiny Tables",
  kind: "multipart",
  difficulty: "medium",
  topics: ["design", "hashing"],
  intro:
    "Build a database small enough to understand completely. It starts with tables you can filter, learns to sort, and then has to stay quick when the tables aren't tiny any more.",
  starter: `class Tables:
    def __init__(self):
        pass

    def create(self, table: str, columns: list[str]) -> None:
        pass

    def insert(self, table: str, row: list) -> None:
        """row has one value per column, in the order given to create."""
        pass

    def select(self, table: str, columns: list[str], where: list = ()) -> list[list]:
        pass
`,
  parts: [
    {
      title: "Part 1: insert and filter",
      prompt:
        'select(table, columns, where=()) returns the rows that meet every condition, in the order they were inserted, each as a list with only the asked columns, in the asked order. A condition is (column, op, value) where op is one of "=", "!=", "<", "<=", ">" and ">=". Raise ValueError for a table or column that doesn\'t exist, in select and in insert, and for a row of the wrong length. Values in one column can always be compared with each other.',
      tests: [
        { name: "pick columns", code: PEOPLE + 'assert db.select("staff", ["age", "name"]) == [[31, "ana"], [45, "bo"], [28, "cy"], [31, "di"]]' },
        { name: "one condition", code: PEOPLE + 'assert db.select("staff", ["name"], [("team", "=", "ops")]) == [["bo"], ["di"]]' },
        { name: "every condition has to hold", code: PEOPLE + 'assert db.select("staff", ["name"], [("age", ">=", 31), ("team", "!=", "ops")]) == [["ana"]]' },
        { name: "all the comparisons", code: PEOPLE + 'def names(op):\n    return "".join(r[0][0] for r in db.select("staff", ["name"], [("age", op, 31)]))\nassert [names(op) for op in ("=", "!=", "<", "<=", ">", ">=")] == ["ad", "bc", "c", "acd", "b", "abd"]' },
        { name: "results are copies", code: PEOPLE + 'db.select("staff", ["name", "team", "age"])[0][0] = "zed"\nassert db.select("staff", ["name"])[0] == ["ana"]' },
        { name: "things that don't exist", code: PEOPLE + 'def refused(action):\n    try:\n        action()\n    except ValueError:\n        return True\n    return False\nassert refused(lambda: db.select("staf", ["name"])) == True\nassert refused(lambda: db.select("staff", ["nam"])) == True\nassert refused(lambda: db.select("staff", ["name"], [("agee", "=", 1)])) == True\nassert refused(lambda: db.insert("staff", ["eve", "web"])) == True\nassert refused(lambda: db.insert("nope", [1])) == True\nassert len(db.select("staff", ["name"])) == 4' },
      ],
      hints: [
        "How will you get from a column's name to the right value in a row?",
        "Keep each table's rows, and a dictionary from column name to position. A dictionary from op to a comparison saves a long chain of ifs.",
        "Write a helper that answers whether one row meets all the conditions. What does it need so it doesn't have to search for column names each time?",
        "Check table and column names before you go through the rows. Otherwise a wrong column in an empty table goes unnoticed.",
      ],
    },
    {
      title: "Part 2: sort and cut",
      prompt:
        'Add two options: select(table, columns, where=(), order_by=(), limit=None). order_by is a list of (column, direction), where direction is "asc" or "desc"; later entries break ties in earlier ones, and rows still tied keep the order they were inserted. You can sort by a column you don\'t ask for. limit keeps only the first so many rows, after sorting.',
      tests: [
        { name: "ascending", code: PEOPLE + 'assert db.select("staff", ["name"], order_by=[("age", "asc")]) == [["cy"], ["ana"], ["di"], ["bo"]]' },
        { name: "descending keeps tied rows in order", code: PEOPLE + 'assert db.select("staff", ["name"], order_by=[("age", "desc")]) == [["bo"], ["ana"], ["di"], ["cy"]]' },
        { name: "two columns, two directions", code: PEOPLE + 'assert db.select("staff", ["team", "name"], order_by=[("team", "desc"), ("name", "asc")]) == [["web", "ana"], ["web", "cy"], ["ops", "bo"], ["ops", "di"]]\nassert db.select("staff", ["name"], order_by=[("team", "asc"), ("name", "desc")]) == [["di"], ["bo"], ["cy"], ["ana"]]' },
        { name: "limit comes last", code: PEOPLE + 'assert db.select("staff", ["name"], [("team", "=", "web")], [("age", "asc")], 1) == [["cy"]]\nassert db.select("staff", ["name"], limit=0) == []\nassert len(db.select("staff", ["name"], limit=99)) == 4' },
        { name: "unknown sort column", code: PEOPLE + 'try:\n    db.select("staff", ["name"], order_by=[("size", "asc")])\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True' },
      ],
      hints: [
        "If the rows were already sorted by the second column, what would sorting them by the first one do to rows that tie?",
        "Python's sort is stable: rows that tie stay in the order they were in. That lets you sort by several columns one at a time.",
        "Get one sort column working, on whole rows, before you pick out the asked columns. Then think about which of several columns should be sorted last.",
        "Go through order_by from its last entry to its first. Use reverse=True for descending, which keeps ties in order; sorting and then reversing the list doesn't.",
      ],
    },
    {
      title: "Part 3: find rows without looking at all of them",
      prompt:
        'Add add_index(table, column). After that, a select with an "=" condition on that column must not go through rows that have another value there. Indexes cover rows inserted before and after they were added, and never change what a select returns. Values in an indexed column can be dictionary keys. The last test runs 20,000 selects on 50,000 rows.',
      tests: [
        { name: "same answers as before", code: PEOPLE + 'db.add_index("staff", "team")\ndb.insert("staff", ["eve", "web", 50])\nassert db.select("staff", ["name"], [("team", "=", "web")]) == [["ana"], ["cy"], ["eve"]]\nassert db.select("staff", ["name"], [("age", ">", 30), ("team", "=", "web")]) == [["ana"], ["eve"]]' },
        { name: "nothing with that value", code: PEOPLE + 'db.add_index("staff", "team")\nassert db.select("staff", ["name"], [("team", "=", "hr")]) == []\nassert db.select("staff", ["name"], [("team", "!=", "ops")]) == [["ana"], ["cy"]]' },
        { name: "two indexes", code: PEOPLE + 'db.add_index("staff", "team")\ndb.add_index("staff", "age")\nassert db.select("staff", ["name"], [("team", "=", "ops"), ("age", "=", 31)]) == [["di"]]\nassert db.select("staff", ["name"], [("team", "=", "ops"), ("team", "=", "web")]) == []' },
        { name: "with sorting", code: PEOPLE + 'db.add_index("staff", "team")\nassert db.select("staff", ["name"], [("team", "=", "web")], [("age", "asc")], 1) == [["cy"]]' },
        { name: "unknown column", code: PEOPLE + 'try:\n    db.add_index("staff", "size")\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True' },
        { name: "20,000 selects on 50,000 rows", code: 'db = Tables()\ndb.create("orders", ["id", "customer"])\nfor i in range(25000):\n    db.insert("orders", [i, i % 10000])\ndb.add_index("orders", "customer")\nfor i in range(25000, 50000):\n    db.insert("orders", [i, i % 10000])\nfound = 0\nfor i in range(20000):\n    found += len(db.select("orders", ["id"], [("customer", "=", i % 10000)]))\nassert found == 100000' },
      ],
      hints: [
        'For an "=" condition, what could you prepare in advance so the matching rows are ready to hand?',
        "An index is a dictionary from each value in a column to the rows that have it, in the order they were inserted.",
        "Build the index from the rows that are already there, then keep it up to date in insert. In select, which list of rows do you now start from?",
        "The index only narrows down where to start, so still check every condition on the rows it gives you. A value the index has never seen means no rows, not all of them.",
      ],
    },
  ],
};
