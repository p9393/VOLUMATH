"""Convert broker wall-clock timestamps without losing the original MT5 value.

Europe/Athens is a configurable hypothesis for the observed broker clock.
Ambiguous or nonexistent local times return None so callers can fail closed.
"""
import math
from datetime import datetime, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def broker_wall_ms_to_utc_ms(value, zone_name='Europe/Athens'):
    try:
        if isinstance(value, bool):
            return None
        numeric = float(value)
        if not math.isfinite(numeric) or numeric <= 0:
            return None
        zone = ZoneInfo(zone_name)
        wall = datetime.fromtimestamp(numeric / 1000, timezone.utc).replace(tzinfo=None)
        candidates = set()
        for fold in (0, 1):
            local = wall.replace(tzinfo=zone, fold=fold)
            utc = local.astimezone(timezone.utc)
            if utc.astimezone(zone).replace(tzinfo=None) == wall:
                candidates.add(round(utc.timestamp() * 1000))
        return next(iter(candidates)) if len(candidates) == 1 else None
    except (ValueError, TypeError, OverflowError, OSError, ZoneInfoNotFoundError):
        return None
