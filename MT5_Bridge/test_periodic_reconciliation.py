"""Read-only MT5 integration: test correction of a deliberately damaged cache."""
import time
from mt5_feeder import MT5FeederClient

feeder = MT5FeederClient()
if not feeder.init_mt5():
    raise SystemExit('MT5 unavailable')
try:
    first = feeder._fetch_m30_bars()
    if not first or len(first['bars']) < 2:
        raise SystemExit('No completed bar available')
    bracket = next((b['bracket_idx'] for b in first['bars'][:-1] if b['footprint']), None)
    if bracket is None:
        raise SystemExit('No completed footprint available')
    entry = feeder.cached_historical_fps[bracket][0]
    price, original = entry['p'], entry['v']
    entry['v'] = original + 1000000000
    feeder.last_full_fp_sync = time.time() - 301
    second = feeder._fetch_m30_bars()
    if not second:
        raise SystemExit('Reconciliation failed')
    restored = next((c for c in feeder.cached_historical_fps[bracket] if c['p'] == price), None)
    if not restored or restored['v'] >= 1000000000:
        raise SystemExit('Damaged cluster not replaced')
    print(f'Reconciliation passed for closed bracket {bracket}; original={original}, restored={restored["v"]}')
finally:
    feeder.stop()
