import type { Problem } from "../types.ts";

export const problem: Problem = {
  id: "path-walker",
  title: "Path Walker",
  kind: "multipart",
  difficulty: "medium",
  topics: ["parsing", "stacks", "strings"],
  intro:
    "Build the part of a shell that works out where a change of folder lands. It starts with plain paths, then has to follow shortcuts, and finally has to survive shortcuts that go wrong.",
  starter: `def walk(cwd: str, path: str) -> str:
    """The folder you're in after 'cd path' from cwd."""
    pass
`,
  parts: [
    {
      title: "Part 1: plain paths",
      prompt:
        'walk(cwd, path) returns the clean absolute path of where you end up. cwd is already clean, like "/" or "/home/ana". A path starting with "/" starts from the top; any other starts from cwd. "." means stay, ".." means go up one folder (at the top it stays there), and repeated or trailing slashes mean nothing. The result has no trailing slash, except for "/" itself.',
      tests: [
        { name: "down and up", code: 'assert walk("/home/ana", "docs/work") == "/home/ana/docs/work"\nassert walk("/home/ana", "../bo") == "/home/bo"' },
        { name: "from the top", code: 'assert walk("/home/ana", "/etc/ssh") == "/etc/ssh"\nassert walk("/home/ana", "/") == "/"' },
        { name: "past the top", code: 'assert walk("/a", "../../../b") == "/b"\nassert walk("/", "..") == "/"' },
        { name: "dots and slashes", code: 'assert walk("/a", "./b//c/./") == "/a/b/c"\nassert walk("/a", "") == "/a"' },
        { name: "names that only look like dots", code: 'assert walk("/a", "...") == "/a/..."\nassert walk("/a", ".git/..x") == "/a/.git/..x"' },
      ],
      hints: [
        "If you handle the path one piece at a time, which pieces change where you are, and how?",
        "Keep the folders you're inside as a stack: a name goes deeper, and '..' comes back up.",
        "Start by deciding what the stack holds before you read any of path. That depends on one thing about path's first character.",
        "Splitting on '/' gives empty pieces for double, leading and trailing slashes, so skip those along with '.'. Going up from an empty stack should do nothing.",
      ],
    },
    {
      title: "Part 2: shortcuts",
      prompt:
        'Add links: walk(cwd, path, links=None). links maps the absolute path of a shortcut to its target. Whenever your walk reaches a shortcut, carry on from its target instead, wherever it is in the path. A target starting with "/" is absolute; any other is relative to the folder that holds the shortcut. Targets can go through more shortcuts. After a shortcut, ".." goes up from where it led, not from where the shortcut was. cwd has no shortcuts in it.',
      tests: [
        { name: "absolute target", code: 'assert walk("/home", "logs", {"/home/logs": "/var/log"}) == "/var/log"' },
        { name: "in the middle of a path", code: 'assert walk("/", "home/logs/app", {"/home/logs": "/var/log"}) == "/var/log/app"' },
        { name: "relative target", code: 'assert walk("/srv", "app/current", {"/srv/app/current": "releases/v7"}) == "/srv/app/releases/v7"\nassert walk("/srv", "app/up", {"/srv/app/up": "../web"}) == "/srv/web"' },
        { name: "up from where it led", code: 'assert walk("/home", "logs/..", {"/home/logs": "/var/log"}) == "/var"' },
        { name: "shortcut to a shortcut", code: 'links = {"/a": "/b/x", "/b": "/c"}\nassert walk("/", "a/y", links) == "/c/x/y"' },
        { name: "same shortcut twice in one path", code: 'assert walk("/", "here/here/here/etc", {"/here": "/"}) == "/etc"' },
        { name: "a longer name isn't the shortcut", code: 'assert walk("/", "log2", {"/log": "/var"}) == "/log2"' },
      ],
      hints: [
        "When you land on a shortcut halfway through, what's left to do, and in which order?",
        "Treat the target's pieces as more path to walk: they go in front of the pieces you haven't handled yet.",
        "After each step down, check whether the folder you're now in is a shortcut. If it is, which folder should its target start from?",
        "For a relative target, take the shortcut's own name off the stack first. For an absolute one, empty the stack. Then walk the target's pieces before the rest of the path.",
      ],
    },
    {
      title: "Part 3: shortcuts that go in circles",
      prompt:
        "If following shortcuts would never end, raise ValueError. A long chain that does end must still work: the last test follows 5,000 shortcuts, so don't rely on a small fixed limit or on one nested call each. Passing through the same shortcut again after you've finished with it is fine, as in Part 2.",
      tests: [
        { name: "points at itself", code: 'try:\n    walk("/", "a", {"/a": "/a"})\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True' },
        { name: "two in a circle", code: 'try:\n    walk("/", "a/x", {"/a": "b", "/b": "/a"})\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True' },
        { name: "a circle that keeps growing", code: 'try:\n    walk("/", "a", {"/a": "/a/b"})\n    raised = False\nexcept ValueError:\n    raised = True\nassert raised == True' },
        { name: "a circle you never reach", code: 'assert walk("/", "ok", {"/a": "/a", "/ok": "/fine"}) == "/fine"' },
        { name: "back through a finished one", code: 'assert walk("/", "a/../a/z", {"/a": "/b/c", "/b/a": "/d"}) == "/d/z"\nassert walk("/", "in/in/z", {"/in": "/box", "/box/in": "/in"}) == "/box/z"' },
        { name: "5,000 shortcuts", code: 'links = {f"/l{i}": f"/l{i + 1}" for i in range(5000)}\nassert walk("/", "l0/end", links) == "/l5000/end"' },
      ],
      hints: [
        "Meeting a shortcut for the second time isn't always a circle. What makes the difference?",
        "It's a circle only if you meet a shortcut again while you're still working through its own target. So track which ones are unfinished.",
        "You already know when a shortcut starts. Find a way to notice when the last piece of its target has been handled, so it can be marked as finished.",
        "Put a marker right after the target's pieces in your list of work: when you reach it, that shortcut is finished. Meeting an unfinished one means ValueError.",
      ],
    },
  ],
};
