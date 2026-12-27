def save_menu(menu):
    out = []

    def write(item):
        label, under = item
        out.append(f"{len(label)}:{len(under)}:{label}")
        for child in under:
            write(child)

    write(menu)
    return "".join(out)


def load_menu(text):
    pos = 0

    def number():
        nonlocal pos
        end = text.index(":", pos)
        value = int(text[pos:end])
        pos = end + 1
        return value

    def read():
        nonlocal pos
        size, count = number(), number()
        label = text[pos : pos + size]
        pos += size
        return [label, [read() for _ in range(count)]]

    return read()
