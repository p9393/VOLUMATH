import unittest
from compare_feed_replays import compare


def replay(times, closes, volumes, proxy=True):
    return {'symbol': 'TEST', 'sessions': [{'date': '2026-12-07', 'cfdProxy': proxy,
        'bars': [{'time': t, 'close': c, 'footprint': [{'v': v}]}
                 for t, c, v in zip(times, closes, volumes)]}]}


class FeedComparisonTests(unittest.TestCase):
    def test_offset_gaps_and_ties(self):
        left = replay([0, 1800, 3600, 7200], [100, 102, 101, 105], [5, 5, 10, 20])
        right = replay([3600, 5400, 7200, 10800], [200, 204, 202, 210], [3, 3, 8, 12], False)
        result = compare(left, right, -3600)
        self.assertEqual(result['matched_bars'], 4)
        self.assertEqual(result['return_pairs'], 2)
        self.assertAlmostEqual(result['activity_rank_correlation'], 1)
        self.assertIsNone(result['return_correlation'])
        self.assertEqual(compare(left, right, 1)['matched_bars'], 0)

    def test_duplicate_bar_rejected(self):
        data = replay([0, 0], [100, 101], [1, 1])
        with self.assertRaises(ValueError):
            compare(data, data, 0)


if __name__ == '__main__':
    unittest.main()
