def shared_lead(reports_to, a, b):
    above_a = {a}
    person = a
    while person in reports_to:
        person = reports_to[person]
        above_a.add(person)
    person = b
    while person not in above_a:
        if person not in reports_to:
            return None
        person = reports_to[person]
    return person
