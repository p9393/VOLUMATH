"""Read-only comparison of full and bracket-by-bracket MT5 session replay."""
from datetime import datetime, timedelta, timezone
import json
import MetaTrader5 as mt5
from mt5_feeder import process_m30_ticks_institutional, TickCursor


def main():
    if not mt5.initialize():
        raise RuntimeError('MT5 unavailable')
    try:
        daily = mt5.copy_rates_from_pos('USTEC', mt5.TIMEFRAME_D1, 0, 1)
        tick = mt5.symbol_info_tick('USTEC')
        if daily is None or len(daily) != 1 or tick is None:
            raise RuntimeError('MT5 session unavailable')
        start = int(daily[-1]['time'])
        end_ms = int(tick.time_msc)
        ticks = mt5.copy_ticks_range('USTEC', datetime.fromtimestamp(start, timezone.utc),
                                     datetime.fromtimestamp(end_ms / 1000, timezone.utc) + timedelta(seconds=1),
                                     mt5.COPY_TICKS_ALL)
        if ticks is None or len(ticks) == 0:
            raise RuntimeError('MT5 ticks unavailable')
        entire, raw, accepted = process_m30_ticks_institutional(ticks, start)
        seed, differences = None, []
        checked = 0
        for index in range(48):
            begin = start + index * 1800
            if begin > tick.time:
                break
            part = ticks[(ticks['time'] >= begin) & (ticks['time'] < begin + 1800)]
            if not len(part):
                continue
            state = {}
            incremental, _, _ = process_m30_ticks_institutional(part, start, init_state=seed, out_state=state)
            seed = state.get('end_states', {}).get(index, seed)
            key = lambda cluster: cluster['p']
            if sorted(entire[index], key=key) != sorted(incremental[index], key=key):
                differences.append(index)
            checked += 1
        print(json.dumps({'raw_ticks': raw, 'accepted_ticks': accepted, 'brackets_checked': checked,
                          'mismatched_brackets': differences}))
        if differences:
            raise SystemExit(1)
    finally:
        mt5.shutdown()


if __name__ == '__main__':
    main()
