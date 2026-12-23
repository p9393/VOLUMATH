"""Compare KDE cutoff on reconstructed CSV footprints, offline and without orders."""
import argparse
import json
import subprocess
from pathlib import Path

from mt5_feeder import process_m30_ticks_institutional
from replay_footprint_csv import read_session


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv_path')
    parser.add_argument('date', help='UTC-assumed date; broker timezone is not verified')
    args = parser.parse_args()
    base, ticks = read_session(args.csv_path, args.date)
    footprints, _, _ = process_m30_ticks_institutional(ticks, base)
    bars = []
    for i, footprint in enumerate(footprints):
        chunk = ticks[(ticks['time'] >= base + i * 1800) & (ticks['time'] < base + (i + 1) * 1800)]
        if not len(chunk) or not footprint:
            continue
        prices = [float(t['last'] if t['last'] > 0 else t['bid'] if t['bid'] > 0 else t['ask']) for t in chunk]
        bars.append({'time': base + i * 1800, 'bracket_idx': i, 'open': prices[0],
                     'high': max(prices), 'low': min(prices), 'close': prices[-1],
                     'vol': len(chunk), 'footprint': footprint})
    script = Path(__file__).with_name('audit_kde_cutoff.js')
    result = subprocess.run(['node', str(script)], input=json.dumps(bars), text=True,
                            capture_output=True, check=True)
    print(f'Date {args.date}: reconstructed proxy footprints, timestamps assumed UTC')
    print(result.stdout, end='')


if __name__ == '__main__':
    main()