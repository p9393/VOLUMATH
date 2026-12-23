"""Replay cursor tests; --mt5 additionally uses actual terminal tick history."""
import sys
import tempfile
import time
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
from types import SimpleNamespace
from pathlib import Path
import numpy as np

import mt5_feeder
from mt5_feeder import TickCursor, MT5FeederClient, tick_query_window, process_m30_ticks_institutional, compute_cfd_flow_weight
from broker_clock import broker_wall_ms_to_utc_ms


class CursorTests(unittest.TestCase):
    def test_broker_clock_winter_summer_and_dst_transitions(self):
        def ms(year, month, day, hour, minute=0):
            return int(datetime(year, month, day, hour, minute, tzinfo=timezone.utc).timestamp() * 1000)
        self.assertEqual(broker_wall_ms_to_utc_ms(ms(2026, 12, 7, 7, 30)), ms(2026, 12, 7, 5, 30))
        self.assertEqual(broker_wall_ms_to_utc_ms(ms(2026, 7, 7, 7, 30)), ms(2026, 7, 7, 4, 30))
        self.assertIsNone(broker_wall_ms_to_utc_ms(ms(2026, 3, 29, 3, 30)))
        self.assertIsNone(broker_wall_ms_to_utc_ms(ms(2026, 10, 25, 3, 30)))
        self.assertIsNone(broker_wall_ms_to_utc_ms(0))
        self.assertIsNone(broker_wall_ms_to_utc_ms(ms(2026, 12, 7, 7), 'Invalid/Timezone'))

    def test_partial_current_session_never_promotes_previous(self):
        content = ('::: CURRENT SESSION :::\n'
                   '1\t| SHAPE: D\t0\n'
                   '::: PREVIOUS SESSION 1 :::\n'
                   '2\t| VALUE AREA: VAL 90.00 | VAH 110.00\t0\n')
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'profile.txt'
            path.write_text(content, encoding='utf-16')
            self.assertIsNone(mt5_feeder.parse_tpo_sessions(str(path)))
            path.write_text(content.replace('::: CURRENT SESSION :::', '::: OTHER :::'), encoding='utf-16')
            self.assertIsNone(mt5_feeder.parse_tpo_sessions(str(path)))

    def test_incomplete_tpo_export_does_not_invent_golden_poc_or_metrics(self):
        content = ('::: CURRENT SESSION :::\n'
                   '1\t| VALUE AREA: VAL 99.00 | VAH 101.00\t0\n'
                   '2\t| TPOC 100.00 VPOC 100.00 DPOC 99.50\t0\n')
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'profile.txt'
            path.write_text(content, encoding='utf-16')
            sessions = mt5_feeder.parse_tpo_sessions(str(path))
        self.assertIsNotNone(sessions)
        self.assertEqual((sessions[0]['val'], sessions[0]['vah'], sessions[0]['vpoc']), (99.0, 101.0, 100.0))
        self.assertEqual(sessions[0]['poc_status'], '')
        self.assertNotIn('delta', sessions[0]['_source_fields'])
        self.assertEqual(sessions[0]['shape'], '')
        self.assertEqual((sessions[0]['effort'], sessions[0]['result'], sessions[0]['intensity']), (0, 0, 0.0))

    def test_tpo_export_tracks_explicit_zero_delta(self):
        content = ('::: CURRENT SESSION :::\n'
                   '1\t| VALUE AREA: VAL 99.00 | VAH 101.00\t0\n'
                   '2\t| SESSION FLOW: +0 Net Delta\t0\n')
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'profile.txt'
            path.write_text(content, encoding='utf-16')
            sessions = mt5_feeder.parse_tpo_sessions(str(path))
        self.assertEqual(sessions[0]['delta'], 0)
        self.assertIn('delta', sessions[0]['_source_fields'])

    def test_proxy_half_step_matches_mql_rounding(self):
        self.assertEqual(compute_cfd_flow_weight(100.25, 100.0, 0, 0, 0), (3, True))
        self.assertEqual(compute_cfd_flow_weight(100.24, 100.0, 0, 0, 0), (2, True))
        self.assertEqual(compute_cfd_flow_weight(100.0, 100.25, 0, 0, 0), (3, True))

    def test_cfd_flow_hand_calculated_and_incremental_match(self):
        dtype = [('time', 'i8'), ('time_msc', 'i8'), ('last', 'f8'),
                 ('bid', 'f8'), ('ask', 'f8'), ('volume', 'i8'), ('flags', 'i8')]
        ticks = np.array([
            (3600, 3600000, 0, 100.0, 101.0, 0, 6),
            (3601, 3601000, 0, 100.2, 101.2, 0, 6),
            (3602, 3602000, 0, 100.2, 101.3, 0, 6),
            (5400, 5400000, 0, 99.9, 100.9, 0, 6),
            (5401, 5401000, 0, 100.5, 101.5, 0, 6),
        ], dtype=dtype)
        full_state = {}
        full, raw, accepted = process_m30_ticks_institutional(ticks, 3600, out_state=full_state)
        self.assertEqual((raw, accepted), (5, 4))
        self.assertEqual(full[0], [{'p': 100.0, 'v': 3, 'b': 3, 's': 0, 'd': 3, 'id': 0, 'rd': 3}])
        by_price = {row['p']: row for row in full[1]}
        self.assertEqual((by_price[100.0]['v'], by_price[100.0]['d'], by_price[100.0]['id']), (9, 3, 6))
        first_state, second_state = {}, {}
        first, _, _ = process_m30_ticks_institutional(ticks[:3], 3600, out_state=first_state)
        second, _, _ = process_m30_ticks_institutional(ticks[3:], 3600, init_state=first_state['end_states'][0], out_state=second_state)
        self.assertEqual(first[0], full[0])
        self.assertEqual(second[1], full[1])
        self.assertEqual(second_state['end_states'][1], full_state['end_states'][1])

    def test_outside_session_ticks_do_not_contaminate_cluster_or_seed(self):
        dtype = [('time', 'i8'), ('time_msc', 'i8'), ('last', 'f8'),
                 ('bid', 'f8'), ('ask', 'f8'), ('volume', 'i8'), ('flags', 'i8')]
        ticks = np.array([
            (3599, 3599000, 0, 50, 51, 0, 6),
            (3600, 3600000, 0, 100, 101, 0, 6),
            (3600 + 48 * 1800, (3600 + 48 * 1800) * 1000, 0, 200, 201, 0, 6),
        ], dtype=dtype)
        state = {}
        fp, _, accepted = process_m30_ticks_institutional(ticks, 3600, out_state=state)
        self.assertEqual(accepted, 1)
        self.assertEqual(fp[0][0]['v'], 1)
        self.assertEqual(fp[-1], [])
        self.assertEqual(state['end_states'][0]['last_price'], 100)

    def test_historical_footprint_preserves_identical_trade_records(self):
        dtype = [('time', 'i8'), ('time_msc', 'i8'), ('last', 'f8'),
                 ('bid', 'f8'), ('ask', 'f8'), ('volume', 'i8'), ('flags', 'i8')]
        ticks = np.array([
            (3600, 3600000, 100, 100, 101, 3, 32),
            (3600, 3600000, 100, 100, 101, 3, 32),
        ], dtype=dtype)
        footprints, raw, accepted = process_m30_ticks_institutional(ticks, 3600)
        self.assertEqual((raw, accepted), (2, 2))
        self.assertEqual(footprints[0][0]['v'], 6)
        self.assertEqual(footprints[0][0]['b'], 6)

    def test_historical_footprint_filters_duplicate_empty_quotes(self):
        dtype = [('time', 'i8'), ('time_msc', 'i8'), ('last', 'f8'),
                 ('bid', 'f8'), ('ask', 'f8'), ('volume', 'i8'), ('flags', 'i8')]
        ticks = np.array([(3600, 3600000, 0, 100, 101, 0, 0)] * 2, dtype=dtype)
        footprints, raw, accepted = process_m30_ticks_institutional(ticks, 3600)
        self.assertEqual((raw, accepted), (2, 1))
        self.assertEqual(footprints[0][0]['v'], 1)

    def test_historical_footprint_uses_real_volume_like_live_feed(self):
        dtype = [('time', 'i8'), ('time_msc', 'i8'), ('last', 'f8'),
                 ('bid', 'f8'), ('ask', 'f8'), ('volume', 'i8'),
                 ('volume_real', 'f8'), ('flags', 'i8')]
        ticks = np.array([(3600, 3600000, 100, 100, 101, 2, 7.0, 32)], dtype=dtype)
        footprints, _, accepted = process_m30_ticks_institutional(ticks, 3600)
        self.assertEqual(accepted, 1)
        self.assertEqual(footprints[0][0]['v'], 7)

    def test_query_window_uses_broker_time_even_if_host_clock_differs(self):
        now_ms = int(datetime.now(timezone.utc).timestamp() * 1000)
        cursor_ms, latest_ms = now_ms + 2 * 3600 * 1000, now_ms + 2 * 3600 * 1000 + 5
        start, end = tick_query_window(cursor_ms, latest_ms)
        self.assertEqual(round(start.timestamp() * 1000), cursor_ms)
        self.assertEqual(round(end.timestamp() * 1000), latest_ms + 1)
        self.assertIsNone(tick_query_window(cursor_ms, cursor_ms - 1))

    def test_overlap_and_multiple_events_in_same_millisecond(self):
        cursor = TickCursor(1000, 1)
        a = {'time_msc': 1000, 'price': 1}
        b = {'time_msc': 1000, 'price': 2}
        c = {'time_msc': 1001, 'price': 3}
        self.assertEqual(cursor.take_new([a, b, c]), [b, c])
        self.assertEqual(cursor.take_new([c]), [])
        d = {'time_msc': 1001, 'price': 4}
        self.assertEqual(cursor.take_new([c, d]), [d])

    def test_failed_tick_reads_do_not_advance_m30_cache(self):
        dtype = [('time', 'i8'), ('open', 'f8'), ('high', 'f8'), ('low', 'f8'), ('close', 'f8'), ('tick_volume', 'i8')]
        m30 = np.array([(1800, 100, 101, 99, 100, 2), (3600, 100, 102, 99, 101, 3)], dtype=dtype)
        d1 = np.array([(0, 100, 102, 99, 101, 5)], dtype=dtype)
        fake = SimpleNamespace(TIMEFRAME_M30=30, TIMEFRAME_D1=1440, COPY_TICKS_ALL=0,
            terminal_info=lambda: SimpleNamespace(connected=True),
            copy_rates_from_pos=lambda symbol, timeframe, *args: m30 if timeframe == 30 else d1,
            copy_ticks_range=lambda *args: None)
        feeder = MT5FeederClient()
        feeder.mt5_ready = True
        with patch.object(mt5_feeder, 'mt5', fake):
            self.assertIsNone(feeder._fetch_m30_bars())
            self.assertIsNone(feeder.cached_historical_fps)
            feeder.cached_historical_fps = [[] for _ in range(48)]
            feeder.cached_b0_time = 0
            feeder.cached_active_bar_time = 1800
            feeder.last_full_fp_sync = time.time()
            self.assertIsNone(feeder._fetch_m30_bars())
            self.assertEqual(feeder.cached_active_bar_time, 1800)

    def test_failed_periodic_full_sync_keeps_existing_cache(self):
        dtype = [('time', 'i8'), ('open', 'f8'), ('high', 'f8'), ('low', 'f8'), ('close', 'f8'), ('tick_volume', 'i8')]
        m30 = np.array([(1800, 100, 101, 99, 100, 2), (3600, 100, 102, 99, 101, 3)], dtype=dtype)
        d1 = np.array([(0, 100, 102, 99, 101, 5)], dtype=dtype)
        requests = []
        def no_ticks(symbol, start, end, flags):
            requests.append(start)
            return None
        fake = SimpleNamespace(TIMEFRAME_M30=30, TIMEFRAME_D1=1440, COPY_TICKS_ALL=0,
            terminal_info=lambda: SimpleNamespace(connected=True),
            copy_rates_from_pos=lambda symbol, timeframe, *args: m30 if timeframe == 30 else d1,
            copy_ticks_range=no_ticks)
        feeder = MT5FeederClient()
        feeder.mt5_ready = True
        previous = [[{'p': 100, 'v': 4}]] + [[] for _ in range(47)]
        feeder.cached_historical_fps = previous
        feeder.cached_b0_time = 0
        feeder.cached_active_bar_time = 3600
        feeder.last_full_fp_sync = time.time() - 301
        with patch.object(mt5_feeder, 'mt5', fake):
            self.assertIsNone(feeder._fetch_m30_bars())
        self.assertEqual(int(requests[0].timestamp()), 0)
        self.assertIs(feeder.cached_historical_fps, previous)
        self.assertEqual(feeder.cached_active_bar_time, 3600)

    def test_replay_mt5_history(self):
        if '--mt5' not in sys.argv:
            self.skipTest('MT5 history check requires --mt5')
        import MetaTrader5 as mt5
        self.assertTrue(mt5.initialize())
        try:
            last = mt5.symbol_info_tick('USTEC')
            self.assertIsNotNone(last)
            end = datetime.fromtimestamp(last.time + 1, timezone.utc)
            ticks = mt5.copy_ticks_range('USTEC', end - timedelta(minutes=5), end, mt5.COPY_TICKS_ALL)
            self.assertIsNotNone(ticks)
            self.assertGreater(len(ticks), 1)
            cursor = TickCursor(int(ticks[0]['time_msc']), 1)
            replayed = []
            # Model repeated inclusive reads, including the previously read boundary.
            for stop in range(2, len(ticks) + 1, 17):
                prefix = ticks[:stop]
                replayed.extend(cursor.take_new(prefix[prefix['time_msc'] >= cursor.timestamp_ms]))
            replayed.extend(cursor.take_new(ticks[ticks['time_msc'] >= cursor.timestamp_ms]))
            self.assertEqual([tuple(t) for t in replayed], [tuple(t) for t in ticks[1:]])
            print(f'MT5 historical replay: {len(ticks) - 1} ticks verified')
            last_bar_start = (last.time // 1800) * 1800
            base = last_bar_start - 1800
            interval_ticks = mt5.copy_ticks_range(
                'USTEC', datetime.fromtimestamp(base, timezone.utc), end, mt5.COPY_TICKS_ALL)
            self.assertIsNotNone(interval_ticks)
            self.assertGreater(len(interval_ticks), 1)
            whole_state, first_state = {}, {}
            whole, _, _ = process_m30_ticks_institutional(interval_ticks, base, out_state=whole_state)
            left = interval_ticks[interval_ticks['time'] < last_bar_start]
            right = interval_ticks[interval_ticks['time'] >= last_bar_start]
            self.assertGreater(len(left), 0)
            self.assertGreater(len(right), 0)
            first, _, _ = process_m30_ticks_institutional(left, base, out_state=first_state)
            later, _, _ = process_m30_ticks_institutional(right, base, init_state=first_state['end_states'][0])
            self.assertEqual(first[0], whole[0])
            self.assertEqual(later[1], whole[1])
            print(f'MT5 incremental footprint comparison: {len(interval_ticks)} ticks verified')
            feeder = MT5FeederClient()
            self.assertTrue(feeder.init_mt5())
            result = feeder._fetch_m30_bars()
            self.assertIsNotNone(result)
            rates = mt5.copy_rates_from_pos('USTEC', mt5.TIMEFRAME_M30, 0, 60)
            by_time = {int(row['time']): row for row in rates}
            for bar in result['bars']:
                rate = by_time[bar['time']]
                for key in ('open', 'high', 'low', 'close'):
                    self.assertAlmostEqual(bar[key], float(rate[key]), places=2)
                self.assertEqual(bar['vol'], int(rate['tick_volume']))
                self.assertEqual(bar['fp_vol'], bar['buy_vol'] + bar['sell_vol'])
                self.assertEqual(bar['delta'], bar['buy_vol'] - bar['sell_vol'])
            print(f"MT5 M30 bar comparison: {len(result['bars'])} bars verified")
        finally:
            mt5.shutdown()


if __name__ == '__main__':
    if '--mt5' in sys.argv:
        sys.argv.remove('--mt5')
        # unittest consumes argv; preserve the opt-in for the test method.
        sys.argv.append('--mt5')
        unittest.main(argv=[sys.argv[0]])
    else:
        unittest.main()
