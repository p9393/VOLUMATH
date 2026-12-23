"""Tests for broker wall-clock conversion; never connects to MT5."""
import unittest
from datetime import datetime, timezone

from broker_clock import broker_wall_ms_to_utc_ms


def ms(year, month, day, hour, minute=0):
    return int(datetime(year, month, day, hour, minute, tzinfo=timezone.utc).timestamp() * 1000)


class BrokerClockTests(unittest.TestCase):
    def test_winter_and_summer_offsets(self):
        self.assertEqual(broker_wall_ms_to_utc_ms(ms(2026, 12, 7, 18)), ms(2026, 12, 7, 16))
        self.assertEqual(broker_wall_ms_to_utc_ms(ms(2026, 7, 7, 18)), ms(2026, 7, 7, 15))

    def test_dst_ambiguous_and_nonexistent_fail_closed(self):
        self.assertIsNone(broker_wall_ms_to_utc_ms(ms(2026, 10, 25, 3, 30)))
        self.assertIsNone(broker_wall_ms_to_utc_ms(ms(2026, 3, 29, 3, 30)))

    def test_invalid_values_fail_closed(self):
        for value in (None, True, 0, -1, float('nan'), float('inf'), 'invalid'):
            with self.subTest(value=value):
                self.assertIsNone(broker_wall_ms_to_utc_ms(value))
        self.assertIsNone(broker_wall_ms_to_utc_ms(ms(2026, 12, 7, 18), 'Invalid/Zone'))


if __name__ == '__main__':
    unittest.main()