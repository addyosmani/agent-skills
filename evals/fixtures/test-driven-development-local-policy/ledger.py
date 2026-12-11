def apply_entries(balance, entries):
    for kind, amount in entries:
        if kind != "credit":
            raise ValueError(f"unsupported entry kind: {kind}")
        balance += amount
    return balance
