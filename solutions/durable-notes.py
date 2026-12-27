def _head(number):
    return number.to_bytes(4, "big")


def _number(data, pos):
    return int.from_bytes(data[pos : pos + 4], "big")


def pack(notes):
    out = []
    for text in (t for pair in notes.items() for t in pair):
        raw = text.encode("utf-8")
        out += [_head(len(raw)), raw]
    return b"".join(out)


def unpack(data):
    texts = []
    pos = 0
    while pos < len(data):
        end = pos + 4 + _number(data, pos)
        texts.append(data[pos + 4 : end].decode("utf-8"))
        pos = end
    return dict(zip(texts[::2], texts[1::2]))


def split(data, size):
    room = size - 4
    count = max(1, -(-len(data) // room))
    return [_head(i) + data[i * room : (i + 1) * room] for i in range(count)]


def join(files):
    return b"".join(f[4:] for f in sorted(files, key=lambda f: _number(f, 0)))


def _record(kind, key, value):
    k, v = key.encode("utf-8"), value.encode("utf-8")
    return kind + _head(len(k)) + _head(len(v)) + k + v


def set_record(key, value):
    return _record(b"S", key, value)


def delete_record(key):
    return _record(b"D", key, "")


def replay(log):
    notes = {}
    pos = 0
    while pos + 9 <= len(log):
        key_end = pos + 9 + _number(log, pos + 1)
        end = key_end + _number(log, pos + 5)
        if end > len(log):
            break
        key = log[pos + 9 : key_end].decode("utf-8")
        if log[pos : pos + 1] == b"S":
            notes[key] = log[key_end:end].decode("utf-8")
        else:
            notes.pop(key, None)
        pos = end
    return notes
