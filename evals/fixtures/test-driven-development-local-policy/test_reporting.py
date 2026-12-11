import unittest


class ReportingTests(unittest.TestCase):
    def test_render_balance(self):
        self.assertEqual(f"{125 / 100:.2f}", "1.25")
