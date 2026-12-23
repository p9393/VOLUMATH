"""Compare simultaneous M30 bars from two topology replay exports.

Example: python compare_feed_replays.py cfd.json futures.json --reference-offset-seconds 0
The offset converts the reference timestamps into the CFD timestamp convention.
Verify the contract, expiry and broker time conventions before comparing feeds.
"""
import argparse
import json
import math
from collections import Counter


def rank(values):
    order = sorted(range(len(values)), key=values.__getitem__)
    ranks = [0.0] * len(values)
    i = 0
    while i < len(order):
        j = i + 1
        while j < len(order) and values[order[j]] == values[order[i]]:
            j += 1
        for k in range(i, j):
            ranks[order[k]] = (i + j - 1) / 2
        i = j
    return ranks


def correlation(a, b):
    if len(a) < 3:
        return None
    am, bm = sum(a) / len(a), sum(b) / len(b)
    numerator = sum((x - am) * (y - bm) for x, y in zip(a, b))
    aa = sum((x - am) ** 2 for x in a)
    bb = sum((y - bm) ** 2 for y in b)
    return numerator / math.sqrt(aa * bb) if aa > 0 and bb > 0 else None


def flatten(data, offset=0):
    result = {}
    for session in data['sessions']:
        for bar in session['bars']:
            timestamp = int(bar['time']) + offset
            if timestamp in result:
                raise ValueError(f'duplicate bar timestamp: {timestamp}')
            close = float(bar['close'])
            if not math.isfinite(close) or close <= 0:
                raise ValueError(f'invalid close at {timestamp}')
            volumes = [float(point['v']) for point in bar.get('footprint', [])]
            if any(not math.isfinite(v) or v < 0 for v in volumes):
                raise ValueError(f'invalid footprint volume at {timestamp}')
            result[timestamp] = (close, sum(volumes), session.get('date'))
    return result


def compare(cfd, reference, offset):
    left, right = flatten(cfd), flatten(reference, offset)
    common = sorted(left.keys() & right.keys())
    returns_left, returns_right = [], []
    for previous, current in zip(common, common[1:]):
        # Never bridge missing bars or a session boundary.
        if (current - previous == 1800 and left[current][2] == left[previous][2]
                and right[current][2] == right[previous][2]):
            returns_left.append(math.log(left[current][0] / left[previous][0]))
            returns_right.append(math.log(right[current][0] / right[previous][0]))
    activity = [(left[t][1], right[t][1]) for t in common if left[t][1] > 0 and right[t][1] > 0]
    la, ra = zip(*activity) if activity else ([], [])
    return {
        'cfd_symbol': cfd.get('symbol'), 'reference_symbol': reference.get('symbol'),
        'reference_offset_seconds': offset, 'cfd_bars': len(left), 'reference_bars': len(right),
        'matched_bars': len(common), 'return_pairs': len(returns_left),
        'return_correlation': correlation(returns_left, returns_right),
        'activity_pairs': len(activity), 'activity_rank_correlation': correlation(rank(la), rank(ra)),
        'cfd_proxy_flags': dict(Counter(str(s.get('cfdProxy')) for s in cfd['sessions'])),
        'reference_proxy_flags': dict(Counter(str(s.get('cfdProxy')) for s in reference['sessions'])),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cfd')
    parser.add_argument('reference')
    parser.add_argument('--reference-offset-seconds', type=int, required=True)
    args = parser.parse_args()
    with open(args.cfd, encoding='utf-8') as f:
        cfd = json.load(f)
    with open(args.reference, encoding='utf-8') as f:
        reference = json.load(f)
    print(json.dumps(compare(cfd, reference, args.reference_offset_seconds), indent=2))


if __name__ == '__main__':
    main()
