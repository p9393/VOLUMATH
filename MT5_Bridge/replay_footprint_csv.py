"""Compare full-session and bracket-by-bracket footprint builds from exported ticks.

Usage: python replay_footprint_csv.py <csv-path> <YYYY-MM-DD>
CSV timestamps are interpreted consistently as UTC for this comparison; the
export's actual broker timezone and session boundary must be verified separately.
This script does not connect to MT5 or place orders.
"""
import argparse
import csv
import sys
from datetime import datetime, timedelta, timezone

import numpy as np

from mt5_feeder import process_m30_ticks_institutional


DTYPE = [('time', 'i8'), ('time_msc', 'i8'), ('last', 'f8'), ('bid', 'f8'),
         ('ask', 'f8'), ('volume', 'i8'), ('volume_real', 'f8'), ('flags', 'i8')]


def read_session(path, day):
    base = datetime.strptime(day, '%Y-%m-%d').replace(tzinfo=timezone.utc)
    end = base + timedelta(days=1)
    rows = []
    with open(path, encoding='utf-8-sig', newline='') as source:
        reader = csv.DictReader(source)
        required = {'time_msc', 'last', 'bid', 'ask', 'volume', 'volume_real', 'flags'}
        if not required.issubset(reader.fieldnames or []):
            raise ValueError('CSV missing fields: ' + ', '.join(sorted(required - set(reader.fieldnames or []))))
        for row in reader:
            timestamp = datetime.fromisoformat(row['time_msc'])
            if timestamp.tzinfo is None:
                timestamp = timestamp.replace(tzinfo=timezone.utc)
            timestamp = timestamp.astimezone(timezone.utc)
            if base <= timestamp < end:
                ms = int(timestamp.timestamp() * 1000)
                rows.append((ms // 1000, ms, float(row['last']), float(row['bid']),
                             float(row['ask']), int(float(row['volume'])),
                             float(row['volume_real']), int(row['flags'])))
    ticks = np.array(rows, dtype=DTYPE)
    if len(ticks) == 0:
        raise ValueError('No ticks found for the selected date')
    if np.any(ticks['time_msc'][1:] < ticks['time_msc'][:-1]):
        raise ValueError('Ticks are not sorted by timestamp; refusing to reorder source data')
    return int(base.timestamp()), ticks


def compare(base, ticks):
    full_state = {}
    full, raw, accepted = process_m30_ticks_institutional(ticks, base, out_state=full_state)
    state = None
    mismatches = []
    total_accepted = 0
    active_brackets = 0
    for bracket in range(48):
        start = base + bracket * 1800
        chunk = ticks[(ticks['time'] >= start) & (ticks['time'] < start + 1800)]
        if not len(chunk):
            continue
        active_brackets += 1
        chunk_state = {}
        partial, _, count = process_m30_ticks_institutional(chunk, base, init_state=state, out_state=chunk_state)
        total_accepted += count
        expected = {item['p']: item for item in full[bracket]}
        actual = {item['p']: item for item in partial[bracket]}
        if expected != actual:
            differing = sum(expected.get(p) != actual.get(p) for p in set(expected) | set(actual))
            mismatches.append((bracket, differing))
        state = chunk_state.get('end_states', {}).get(bracket, state)
    if total_accepted != accepted:
        mismatches.append(('accepted_ticks', (accepted, total_accepted)))
    return {'ticks': raw, 'accepted': accepted, 'brackets': active_brackets,
            'clusters': sum(map(len, full)), 'mismatches': mismatches,
            'is_cfd_proxy': full_state.get('is_cfd_proxy')}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv_path')
    parser.add_argument('date', help='session date interpreted as UTC (YYYY-MM-DD)')
    args = parser.parse_args()
    try:
        base, ticks = read_session(args.csv_path, args.date)
        result = compare(base, ticks)
    except (ValueError, OSError, KeyError) as exc:
        print(f'Replay error: {exc}', file=sys.stderr)
        return 2
    for key, value in result.items():
        print(f'{key}: {value}')
    print('PASS: full and bracket-by-bracket footprints match' if not result['mismatches'] else 'FAIL: footprints differ')
    return 1 if result['mismatches'] else 0


if __name__ == '__main__':
    raise SystemExit(main())