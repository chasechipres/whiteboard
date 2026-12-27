def shelve_kits(kits):
    shelves = {}
    for kit in kits:
        shelves.setdefault("".join(sorted(kit)), []).append(kit)
    return list(shelves.values())
