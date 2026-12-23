"""Read-only inspection of USTEC M1 bar timestamps around the weekly close.

Timestamps are printed as encoded by MT5; the broker's server-time convention
must be checked against a live quote before interpreting them as civil time.
"""
from datetime import datetime, timedelta, timezone
import MetaTrader5 as mt5

if not mt5.initialize():
    raise SystemExit('MT5 non disponibile')
try:
    now = datetime.now(timezone.utc)
    friday = (now - timedelta(days=(now.weekday() - 4) % 7)).date()
    for week in range(5):
        day = friday - timedelta(days=7 * week)
        start = datetime(day.year, day.month, day.day, 20, tzinfo=timezone.utc)
        end = start + timedelta(hours=9)
        bars = mt5.copy_rates_range('USTEC', mt5.TIMEFRAME_M1, start, end)
        if bars is None or len(bars) == 0:
            print(f'{day}: nessuna barra disponibile')
            continue
        counts = {}
        for bar in bars:
            stamp = datetime.fromtimestamp(int(bar['time']), timezone.utc)
            key = stamp.strftime('%d %H:') + ('00' if stamp.minute < 30 else '30')
            counts[key] = counts.get(key, 0) + 1
        print(f'{day}: {len(bars)} barre; ultimo timestamp MT5 {datetime.fromtimestamp(int(bars[-1]["time"]), timezone.utc).isoformat()}; intervalli {counts}')
finally:
    mt5.shutdown()
