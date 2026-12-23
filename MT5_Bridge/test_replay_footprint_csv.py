import csv
import tempfile
import unittest
from pathlib import Path

from replay_footprint_csv import compare, read_session


class ReplayFootprintTests(unittest.TestCase):
    def write_ticks(self, rows):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        path = Path(directory.name) / 'ticks.csv'
        with path.open('w', encoding='utf-8', newline='') as output:
            writer = csv.writer(output)
            writer.writerow(['time_msc', 'last', 'bid', 'ask', 'volume', 'volume_real', 'flags'])
            writer.writerows(rows)
        return path

    def test_reads_session_and_compares_across_empty_brackets(self):
        path = self.write_ticks([
            ['2026-11-26 00:00:01.100', 0, 100, 101, 0, 0, 6],
            ['2026-11-26 01:00:01.200', 0, 100.2, 101.2, 0, 0, 6],
            ['2026-11-27 00:00:00.000', 0, 101, 102, 0, 0, 6],
        ])
        base, ticks = read_session(path, '2026-11-26')
        result = compare(base, ticks)
        self.assertEqual(result['ticks'], 2)
        self.assertEqual(result['brackets'], 2)
        self.assertEqual(result['mismatches'], [])

    def test_rejects_out_of_order_ticks(self):
        path = self.write_ticks([
            ['2026-11-26 00:00:02', 0, 100, 101, 0, 0, 6],
            ['2026-11-26 00:00:01', 0, 100, 101, 0, 0, 6],
        ])
        with self.assertRaisesRegex(ValueError, 'not sorted'):
            read_session(path, '2026-11-26')

    def test_rejects_missing_session(self):
        path = self.write_ticks([['2026-11-25 00:00:01', 0, 100, 101, 0, 0, 6]])
        with self.assertRaisesRegex(ValueError, 'No ticks'):
            read_session(path, '2026-11-26')


if __name__ == '__main__':
    unittest.main()