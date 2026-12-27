class Truck:
    def __init__(self, id, next=None):
        self.id = id
        self.next = next


def flip_squads(first, size):
    stand_in = Truck(None, first)
    before = stand_in
    while True:
        last = before
        for _ in range(size):
            last = last.next
            if last is None:
                return stand_in.next
        squad_first, after = before.next, last.next
        prev, truck = after, squad_first
        while truck is not after:
            truck.next, prev, truck = prev, truck, truck.next
        before.next = last
        before = squad_first
