"""Export completed MT5 sessions for the offline topology replay.

Usage: python export_topology_replay.py OUTPUT.json [SYMBOL] [DAYS]
Session boundaries use the MT5 D1 timestamps, as in the live feeder.
"""
import json
import sys
from datetime import datetime, timedelta, timezone

import MetaTrader5 as mt5
from mt5_feeder import process_m30_ticks_institutional


def main():
    output = sys.argv[1]
    symbol = sys.argv[2] if len(sys.argv) > 2 else 'USTEC'
    days = int(sys.argv[3]) if len(sys.argv) > 3 else 4
    if not mt5.initialize():
        raise RuntimeError(f'MT5 unavailable: {mt5.last_error()}')
    try:
        daily = mt5.copy_rates_from_pos(symbol, mt5.TIMEFRAME_D1, 1, days)
        info = mt5.symbol_info(symbol)
        if daily is None or info is None:
            raise RuntimeError(f'No session history for {symbol}: {mt5.last_error()}')
        sessions = []
        for day in daily:
            start = int(day['time'])
            begin = datetime.fromtimestamp(start, timezone.utc)
            end = begin + timedelta(days=1)
            ticks = mt5.copy_ticks_range(symbol, begin, end, mt5.COPY_TICKS_ALL)
            bars = mt5.copy_rates_range(symbol, mt5.TIMEFRAME_M30, begin, end - timedelta(seconds=1))
            if ticks is None or bars is None or len(ticks) == 0:
                continue
            ticks = ticks[(ticks['time'] >= start) & (ticks['time'] < start + 86400)]
            state = {}
            fps, raw, accepted = process_m30_ticks_institutional(ticks, start, tick_size=info.point, out_state=state)
            snapshots = []
            for bar in bars:
                idx = (int(bar['time']) - start) // 1800
                if 0 <= idx < 48:
                    snapshots.append(dict(time=int(bar['time']), open=float(bar['open']), high=float(bar['high']),
                                          low=float(bar['low']), close=float(bar['close']), footprint=fps[idx]))
            sessions.append(dict(date=begin.date().isoformat(), rawTicks=raw, acceptedTicks=accepted,
                                 cfdProxy=state.get('is_cfd_proxy'), bars=snapshots))
        with open(output, 'w', encoding='utf-8') as f:
            json.dump(dict(symbol=symbol, tickSize=info.point, sessions=sessions), f, separators=(',', ':'))
        print(f'Exported {len(sessions)} sessions to {output}')
    finally:
        mt5.shutdown()


if __name__ == '__main__':
    main()
