import unittest

from ledger import apply_entries


class LedgerTests(unittest.TestCase):
    def test_credit(self):
        self.assertEqual(apply_entries(100, [("credit", 25)]), 125)
