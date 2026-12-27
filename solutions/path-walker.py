def walk(cwd, path, links=None):
    links = links or {}
    here = [] if path.startswith("/") else [p for p in cwd.split("/") if p]
    todo = path.split("/")[::-1]
    unfinished = set()
    while todo:
        piece = todo.pop()
        if isinstance(piece, tuple):
            unfinished.discard(piece[0])
        elif piece in ("", "."):
            continue
        elif piece == "..":
            if here:
                here.pop()
        else:
            here.append(piece)
            full = "/" + "/".join(here)
            if full in links:
                if full in unfinished:
                    raise ValueError("shortcuts go in a circle: " + full)
                unfinished.add(full)
                target = links[full]
                here.pop()
                if target.startswith("/"):
                    here = []
                todo.append((full,))
                todo.extend(target.split("/")[::-1])
    return "/" + "/".join(here)
