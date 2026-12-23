#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
mt5_feeder.py — VoluMath Native MT5 High-Speed Feeder (US500 Exclusive)
Streams live ticks, Level 2 depth, M30 rates, and Dalton TPO data from MetaTrader 5
directly to VoluMath Universal Gateway on ws://127.0.0.1:8888.
Zero VWAP compliance: Pure TPO, Footprint, and Order Flow microstructure.
"""

import os
import sys
import time
import json
import asyncio
import logging
import math
import re
import threading
from collections import deque
from datetime import datetime, timezone, timedelta
from types import SimpleNamespace
from typing import Optional, Dict, Any, List, Tuple
from broker_clock import broker_wall_ms_to_utc_ms

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    datefmt='%H:%M:%S',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("MT5_FEEDER")

try:
    import MetaTrader5 as mt5
    MT5_AVAILABLE = True
except ImportError:
    mt5 = None
    MT5_AVAILABLE = False
    logger.error("Modulo MetaTrader5 non installato nel runtime Python corrente!")

try:
    import numpy as np
    NUMPY_AVAILABLE = True
except ImportError:
    np = None
    NUMPY_AVAILABLE = False

try:
    import websockets
except ImportError:
    logger.error("Modulo websockets non installato! Installa con: pip install websockets")
    sys.exit(1)

GATEWAY_WS_URL = os.environ.get("VOLUMATH_GATEWAY_WS_URL", "ws://127.0.0.1:8888")
TARGET_SYMBOL = "US500"
BROKER_TIMEZONE = os.environ.get('VOLUMATH_BROKER_TIMEZONE', 'Europe/Athens')
TICK_SIZE = 0.01  # Reale symbol_info(US500).trade_tick_size su IC Markets; aggiornato dinamicamente in init_mt5()
PRICE_STEP = 0.05  # Griglia predefinita TPO ADVANCED US500: 20 tick da 0.01
DECIMALS = 2
FULL_FOOTPRINT_SYNC_SECONDS = 300.0
TPO_FILE_PATH = os.path.expandvars(r"%APPDATA%\MetaQuotes\Terminal\Common\Files\TPO_DATA_US500.txt")


class TickCursor:
    """Cursor inclusivo: conserva anche eventi distinti nello stesso millisecondo."""
    def __init__(self, timestamp_ms: int, count_at_timestamp: int = 0):
        self.timestamp_ms = int(timestamp_ms)
        self.count_at_timestamp = int(count_at_timestamp)

    def take_new(self, records):
        previous_ms = self.timestamp_ms
        previous_count = self.count_at_timestamp
        seen_at_previous = 0
        selected = []
        for record in records:
            timestamp_ms = int(record['time_msc'])
            if timestamp_ms < previous_ms:
                continue
            if timestamp_ms == previous_ms:
                seen_at_previous += 1
                if seen_at_previous <= previous_count:
                    continue
            selected.append(record)
            if timestamp_ms == self.timestamp_ms:
                self.count_at_timestamp += 1
            else:
                self.timestamp_ms = timestamp_ms
                self.count_at_timestamp = 1
        return selected


def tick_query_window(cursor_ms: int, latest_ms: int):
    """Use MT5's latest timestamp as the bound; host and broker clocks may differ."""
    if cursor_ms <= 0 or latest_ms < cursor_ms:
        return None
    return (datetime.fromtimestamp(cursor_ms / 1000, timezone.utc),
            datetime.fromtimestamp(latest_ms / 1000, timezone.utc) + timedelta(milliseconds=1))


def is_market_closed(now_dt: Optional[datetime] = None) -> bool:
    """
    WEEKEND & MARKET CLOSED GUARD (US500 24/5 CET):
    - Venerdi' (weekday 4) dalle 22:15 CET in poi (Overweek Close)
    - Sabato (weekday 5): chiuso tutto il giorno
    - Domenica (weekday 6): chiuso fino alle 23:00 CET
    - Lun-Gio (weekday 0..3): pausa manutenzione giornaliera 23:00-23:59 CET
    - MT5 Symbol check: SYMBOL_TRADE_MODE_DISABLED o 0 deals nel weekend
    """
    now = now_dt or datetime.now()
    wd = now.weekday()
    if wd == 4 and (now.hour > 22 or (now.hour == 22 and now.minute >= 15)):
        return True
    if wd == 5:
        return True
    if wd == 6 and now.hour < 23:
        return True
    if wd in (0, 1, 2, 3) and now.hour == 23:
        return True
    if mt5 and MT5_AVAILABLE:
        try:
            si = mt5.symbol_info(TARGET_SYMBOL)
            # IC Markets CFD (US500) riporta sempre session_deals=0 anche a mercato aperto:
            # la finestra domenica >=23:00 CET usa orario + trade_mode reale del broker.
            if si and hasattr(si, 'trade_mode') and si.trade_mode == mt5.SYMBOL_TRADE_MODE_DISABLED:
                return True
        except Exception:
            pass
    return False


def compute_disp_log(disp: int) -> int:
    """
    Compat helper lineare normalizzato (deprecata compressione log2 che invertiva i rally CFD).
    """
    if disp <= 1:
        return 1
    return min(5000, int(disp))


def compute_cfd_flow_weight(
    price: float,
    last_price: float,
    raw_vol: int,
    flags: int,
    tick_last: float,
    tick_size: float = 0.01,
    decimals: int = 2,
) -> Tuple[int, bool]:
    """
    Peso unificato coerente con TPO ADVANCED US500.mq5:
    - Trade tape reale (volume > 1, o last>0 con vol>0, o flag BUY/SELL): preserva volume reale (is_cfd_proxy=False).
    - CFD quote-only (IC Markets US500: last=0, volume=0, solo Bid/Ask): Linear Price-Displacement Flow
      normalizzato sul passo quote minimo effettivo (0.10 pt per US500 a 2 decimali con tick_size=0.01).
    """
    has_buy = (flags & 32) != 0
    has_sell = (flags & 64) != 0
    has_real_trade = (raw_vol > 1) or (tick_last > 0.0 and raw_vol > 0) or has_buy or has_sell
    if has_real_trade:
        return (int(raw_vol) if raw_vol >= 1 else 1), False

    q_step = 0.10 if (0.0 < tick_size < 0.05 and decimals == 2) else (tick_size if tick_size > 0.0 else 0.10)
    if last_price > 0.0 and q_step > 0.0:
        # MQL5 MathRound rounds positive half steps upward; Python round uses
        # ties-to-even. A small tolerance absorbs floating-point quote noise.
        q = int(math.floor(abs(price - last_price) / q_step + 0.500000001))
        return max(1, min(5000, q)), True
    return 1, True


def process_m30_ticks_institutional(
    ticks,
    session_base_time: int,
    step: float = 1.0,
    tick_size: float = 0.01,
    max_brackets: int = 48,
    init_state: Optional[Dict[str, Any]] = None,
    out_state: Optional[Dict[str, Any]] = None,
):
    """
    Applica il Dedup Istituzionale e il Price-Displacement-Weighted Flow lineare
    coerente con TPO ADVANCED US500.mq5 sulle barre odierne.
    Ancora bracket_idx alla mezzanotte di sessione broker (session_base_time = D1[-1].time)
    preservando la continuita' di stato tra sincronizzazioni incrementali.
    """
    fps: List[List[Dict[str, Any]]] = [[] for _ in range(max_brackets)]
    if ticks is None or len(ticks) == 0:
        return fps, 0, 0

    raw_ticks = len(ticks)
    accepted_ticks = 0
    st0 = init_state or {}
    last_price = float(st0.get('last_price', -1.0))
    last_msc = int(st0.get('last_msc', 0))
    last_flags = int(st0.get('last_flags', 0))
    last_vol = int(st0.get('last_vol', 0))
    last_dir_buy = bool(st0.get('last_dir_buy', True))
    has_any_real_trade = False

    bracket_clusters: List[Dict[float, Dict[str, Any]]] = [{} for _ in range(max_brackets)]
    end_states: Dict[int, Dict[str, Any]] = {}
    eff_tick = tick_size if tick_size > 0 else 0.01
    names = ticks.dtype.names if hasattr(ticks, 'dtype') and ticks.dtype else ()
    has_msc = 'time_msc' in names
    has_vol = 'volume' in names
    has_real_vol = 'volume_real' in names

    for t in ticks:
        # Limit the calculation to this session. Do not let out-of-session
        # records alter either a bracket or the seed state for later batches.
        raw_b = (int(t['time']) - session_base_time) // 1800
        if raw_b < 0 or raw_b >= max_brackets:
            continue
        raw_last = float(t['last'])
        p = raw_last
        if p <= 0.0:
            p = float(t['bid'])
        if p <= 0.0:
            p = float(t['ask'])
        if p <= 0.0:
            continue

        time_msc = int(t['time_msc']) if has_msc else int(t['time']) * 1000
        flags = int(t['flags'])
        real_vol = float(t['volume_real']) if has_real_vol else 0.0
        raw_vol = int(real_vol if real_vol > 0 else (t['volume'] if has_vol else 0))

        has_buy = (flags & 32) != 0
        has_sell = (flags & 64) != 0

        # 1. Dedup Istituzionale (TPO ADVANCED US500.mq5)
        is_exact_dup = p == last_price and time_msc == last_msc and flags == last_flags and raw_vol == last_vol
        # Identical trade records may be distinct fills within the same millisecond.
        # Match the live path: only suppress an exact duplicate without trade evidence.
        if is_exact_dup and not (has_buy or has_sell or raw_vol > 0):
            continue
        if p == last_price and not has_buy and not has_sell and raw_vol == 0:
            continue

        accepted_ticks += 1
        v, is_cfd = compute_cfd_flow_weight(p, last_price, raw_vol, flags, raw_last, eff_tick, DECIMALS)
        if not is_cfd:
            has_any_real_trade = True

        if has_buy:
            is_buy = True
            last_dir_buy = True
        elif has_sell:
            is_buy = False
            last_dir_buy = False
        else:
            if p > last_price and last_price > 0.0:
                is_buy = True
                last_dir_buy = True
            elif p < last_price and last_price > 0.0:
                is_buy = False
                last_dir_buy = False
            else:
                is_buy = last_dir_buy

        last_price = p
        last_msc = time_msc
        last_flags = flags
        last_vol = raw_vol

        b_idx = raw_b
        end_states[b_idx] = {
            'last_price': last_price,
            'last_msc': last_msc,
            'last_flags': last_flags,
            'last_vol': last_vol,
            'last_dir_buy': last_dir_buy,
        }
        p_bin = round(round(p / step) * step, 2)

        # Impulso >= 0.50 pt (>= 5 step da 0.10 pt) per CFD, >= 10 contratti su Futures reali
        inst_thresh = 5 if is_cfd else 10
        is_inst = (v >= inst_thresh)
        sd = v if is_buy else -v

        b_dict = bracket_clusters[b_idx]
        cluster = b_dict.get(p_bin)
        if cluster is None:
            b_dict[p_bin] = {
                'p': p_bin,
                'v': v,
                'b': v if is_buy else 0,
                's': 0 if is_buy else v,
                'd': sd,
                'id': sd if is_inst else 0,
                'rd': 0 if is_inst else sd,
            }
        else:
            cluster['v'] += v
            if is_buy:
                cluster['b'] += v
            else:
                cluster['s'] += v
            cluster['d'] += sd
            if is_inst:
                cluster['id'] += sd
            else:
                cluster['rd'] += sd

    for b_idx in range(max_brackets):
        if bracket_clusters[b_idx]:
            fps[b_idx] = list(bracket_clusters[b_idx].values())

    if out_state is not None:
        out_state['end_states'] = end_states
        out_state['is_cfd_proxy'] = not has_any_real_trade

    return fps, raw_ticks, accepted_ticks


def parse_tpo_sessions(filepath: str) -> Optional[List[Dict[str, Any]]]:
    """Legge e decodifica il file TPO_DATA_US500.txt generato da TPO ADVANCED US500.mq5."""
    if not os.path.exists(filepath):
        return None
    # Non mostrare come corrente un export abbandonato da settimane.
    try:
        if time.time() - os.path.getmtime(filepath) > 72 * 3600:
            return None
    except OSError:
        return None
    content = ""
    for attempt in range(2):
        try:
            with open(filepath, 'rb') as fb:
                before = os.fstat(fb.fileno())
                raw = fb.read()
                after = os.fstat(fb.fileno())
            current_stat = os.stat(filepath)
            if (before.st_size != after.st_size or before.st_mtime_ns != after.st_mtime_ns or
                    after.st_size != current_stat.st_size or after.st_mtime_ns != current_stat.st_mtime_ns or
                    len(raw) != after.st_size):
                if attempt == 0:
                    time.sleep(0.02)
                    continue
                return None
            if not raw:
                if attempt == 0:
                    time.sleep(0.02)
                    continue
                return None
            enc = 'utf-16' if raw.startswith((b'\xff\xfe', b'\xfe\xff')) else 'utf-16-le'
            content = raw.decode(enc, errors='ignore')
            if ':::' in content:
                break
        except Exception as e:
            logger.debug(f"Errore lettura TPO file (attempt {attempt}): {e}")
        if attempt == 0:
            time.sleep(0.02)
    if not content or ':::' not in content:
        return None

    sections = re.split(r':::\s*(.*?)\s*:::', content)
    # Never promote a previous session to the current session if the export
    # was incomplete or malformed while the indicator was rewriting it.
    if len(sections) < 3 or sections[1].strip().upper() != 'CURRENT SESSION':
        return None
    sessions = []
    for i in range(1, len(sections), 2):
        sec_title = sections[i].strip()
        sec_body = sections[i+1] if i+1 < len(sections) else ''
        lines = [l.strip() for l in sec_body.split('\n') if l.strip()]

        sess_data = {
            'title': sec_title,
            'shape': '',
            'shape_adv': '',
            'open_cond': '',
            'poc_status': '',
            'tails': '',
            'evr': '',
            'evr_sensor': '',
            'order_flow': '',
            'total_vol': 0,
            'dedup': 0.0,
            'intensity': 0.0,
            'delta': 0,
            'quality': 0.0,
            'effort': 0,
            'result': 0,
            'press_buy': 0.0,
            'press_sell': 0.0,
            'wall': 0.0,
            'wall_dom': 50.0,
            'poc_atk': 0,
            'poc_shld': 0,
            'defense_pct': 0.0,
            'poc_defense': '',
            'live_bracket': '',
            'vah': 0.0,
            'val': 0.0,
            'va_pos': '',
            'tpoc': 0.0,
            'vpoc': 0.0,
            'dpoc': 0.0,
            'confluent_poc': 0.0,
            'extreme_trap': '',
            'raw_lines': [],
            '_source_fields': []
        }
        for l in lines:
            parts = l.split('\t')
            txt = parts[1] if len(parts) > 1 else parts[0]
            sess_data['raw_lines'].append(txt)
            if 'SHAPE:' in txt:
                m = re.search(r'SHAPE:\s*([A-Za-z])', txt)
                if m:
                    sess_data['shape'] = m.group(1)
                m_adv = re.search(r'Adv:\s*([A-Za-z]+)', txt)
                if m_adv:
                    adv_val = m_adv.group(1).upper()
                    # TPO ADVANCED US500.mq5 usa "(Adv: P)" come fallback quando m_profile_shape_adv == ""
                    if adv_val == 'P' and sess_data.get('shape') in ('D', 'b', 'N', 'B', '?'):
                        adv_val = ''
                    sess_data['shape_adv'] = adv_val
            elif 'OPEN:' in txt:
                sess_data['open_cond'] = txt.replace('| OPEN:', '').strip()
            elif 'POC STATUS:' in txt:
                sess_data['poc_status'] = txt.replace('| POC STATUS:', '').strip()
            elif 'TAILS:' in txt:
                sess_data['tails'] = txt.replace('| TAILS:', '').strip()
            elif 'EVR Metrics:' in txt:
                sess_data['evr_metrics'] = txt.replace('| EVR Metrics:', '').strip()
                m_evr = re.search(r'Effort\s*(\d+)%\s*\|\s*Result\s*(\d+)%', txt)
                if m_evr:
                    try:
                        sess_data['effort'] = int(m_evr.group(1))
                        sess_data['result'] = int(m_evr.group(2))
                    except Exception:
                        pass
            elif 'EVR Sensor:' in txt:
                val = txt.replace('| EVR Sensor:', '').strip()
                sess_data['evr'] = val
                sess_data['evr_sensor'] = val
            elif 'ORDER FLOW REGIME:' in txt:
                val = txt.replace('| ORDER FLOW REGIME:', '').strip()
                sess_data['order_flow'] = val
                if not sess_data['evr']:
                    sess_data['evr'] = val
            elif 'TOTAL VOL:' in txt:
                m = re.search(r'TOTAL VOL:\s*([\d\.]+)', txt)
                if m:
                    try: sess_data['total_vol'] = int(float(m.group(1).replace('.', '')))
                    except Exception: pass
                m_dedup = re.search(r'Dedup:\s*([\d\.]+)%', txt)
                if m_dedup:
                    try: sess_data['dedup'] = float(m_dedup.group(1))
                    except Exception: pass
                m_int = re.search(r'INTENSIT[^\:]*:\s*([\d\.]+)', txt)
                if m_int:
                    try: sess_data['intensity'] = float(m_int.group(1))
                    except Exception: pass
            elif 'SESSION FLOW:' in txt:
                m = re.search(r'SESSION FLOW:\s*([\+\-\d\.]+)', txt)
                if m:
                    try:
                        sess_data['delta'] = int(float(m.group(1).replace('.', '')))
                        sess_data['_source_fields'].append('delta')
                    except Exception: pass
                m_qual = re.search(r'QUALIT[^\:]*:\s*[A-Za-z\s]+\(([\d\.]+)\)', txt)
                if m_qual:
                    try: sess_data['quality'] = float(m_qual.group(1))
                    except Exception: pass
            elif 'SESSION PRESSURE:' in txt:
                m_press = re.search(r'SESSION PRESSURE:\s*B\s*([\d\.]+)\s*vs\s*S\s*([\d\.]+)', txt)
                if m_press:
                    try:
                        sess_data['press_buy'] = float(m_press.group(1).replace('.', ''))
                        sess_data['press_sell'] = float(m_press.group(2).replace('.', ''))
                    except Exception: pass
            elif 'SESSION WALL:' in txt:
                m_wall = re.search(r'SESSION WALL:\s*([\+\-\d\.]+)', txt)
                if m_wall:
                    try: sess_data['wall'] = float(m_wall.group(1).replace('.', ''))
                    except Exception: pass
                m_dom = re.search(r'dom:\s*([\d\.]+)%', txt)
                if m_dom:
                    try: sess_data['wall_dom'] = float(m_dom.group(1))
                    except Exception: pass
            elif 'POC DEFENSE:' in txt:
                sess_data['poc_defense'] = txt.replace('| POC DEFENSE:', '').strip()
                m_atk = re.search(r'Atk\s*([\+\-\d\.]+)', txt)
                if m_atk:
                    try: sess_data['poc_atk'] = int(float(m_atk.group(1).replace('.', '')))
                    except Exception: pass
                m_shld = re.search(r'Shld\s*([\d\.]+)', txt)
                if m_shld:
                    try: sess_data['poc_shld'] = int(float(m_shld.group(1).replace('.', '')))
                    except Exception: pass
                m_def = re.search(r'DIFESA:\s*([\d\.]+)%', txt)
                if m_def:
                    try: sess_data['defense_pct'] = float(m_def.group(1))
                    except Exception: pass
            elif 'LIVE BRACKET' in txt:
                sess_data['live_bracket'] = txt.replace('| LIVE BRACKET', '').strip()
            elif 'VALUE AREA:' in txt:
                m = re.search(r'VAL\s+([\d\.]+)\s+\|\s+VAH\s+([\d\.]+)(?:\s+\[(.*?)\])?', txt)
                if m:
                    sess_data['val'] = float(m.group(1))
                    sess_data['vah'] = float(m.group(2))
                    if m.group(3):
                        sess_data['va_pos'] = m.group(3).strip()
            elif 'TPOC' in txt and 'VPOC' in txt:
                m = re.search(r'TPOC\s+([\d.]+|N/A)\s+VPOC\s+([\d.]+|N/A)\s+DPOC\s+([\d.]+|N/A)', txt, re.I)
                if m:
                    for key, value in zip(('tpoc', 'vpoc', 'dpoc'), m.groups()):
                        sess_data[key] = float(value) if value.upper() != 'N/A' else 0.0
            elif 'CONFLUENT POC' in txt:
                m = re.search(r':\s*([\d\.]+)', txt)
                if m: sess_data['confluent_poc'] = float(m.group(1))
            elif 'EXTREME TRAP:' in txt:
                sess_data['extreme_trap'] = txt.replace('| EXTREME TRAP:', '').strip()
        if not sess_data['order_flow'] and (sess_data['evr_sensor'] or sess_data['live_bracket']):
            evr_part = sess_data['evr_sensor'] or sess_data['evr'] or 'ACTIVE'
            brk_m = re.search(r'\[([^\]]+)\]\s*$', sess_data['live_bracket'])
            sess_data['order_flow'] = f"{evr_part} [{brk_m.group(1)}]" if brk_m else evr_part
        if sess_data.get('tpoc', 0) > 0 or sess_data.get('vpoc', 0) > 0 or sess_data.get('total_vol', 0) > 0 or sess_data.get('vah', 0) > 0:
            sessions.append(sess_data)
    return sessions if sessions and sessions[0]['title'].strip().upper() == 'CURRENT SESSION' else None


def build_depth_payload(bid: float, ask: float, symbol: str = TARGET_SYMBOL, levels_count: int = 20, level_step: float = 0.25, decimals: int = DECIMALS) -> Dict[str, Any]:
    """
    Legge Level 2 reale da MT5 se disponibile (MarketBookGet);
    altrimenti costruisce una curva DOM 20x20 coerente attorno al Bid/Ask reale US500.
    """
    import math
    if mt5 and MT5_AVAILABLE:
        try:
            book = mt5.market_book_get(symbol)
            if book and len(book) > 0:
                # In MT5 Python API: BOOK_TYPE_SELL=1 (ask), BOOK_TYPE_BUY=2 (bid), SELL_MARKET=3, BUY_MARKET=4
                bids_real = [[round(float(x.price), decimals),
                              int(getattr(x, 'volume_real', 0) or getattr(x, 'volume', 0))]
                             for x in book if getattr(x, 'type', 0) in (2, 4)]
                asks_real = [[round(float(x.price), decimals),
                              int(getattr(x, 'volume_real', 0) or getattr(x, 'volume', 0))]
                             for x in book if getattr(x, 'type', 0) in (1, 3)]
                if bids_real and asks_real:
                    bids_real.sort(key=lambda x: -x[0])
                    asks_real.sort(key=lambda x: x[0])
                    spread_real = round(asks_real[0][0] - bids_real[0][0], decimals)
                    return {
                        "bids": bids_real[:levels_count],
                        "asks": asks_real[:levels_count],
                        "spread": max(0.01, spread_real),
                        "synthetic": False
                    }
        except Exception:
            pass

    bids = []
    asks = []
    best_bid = round(bid, decimals)
    best_ask = round(ask if ask > bid else bid + level_step, decimals)

    for i in range(levels_count):
        p_bid = round(best_bid - i * level_step, decimals)
        p_ask = round(best_ask + i * level_step, decimals)
        decay = math.exp(-i / 8.0)
        v_bid = max(1, int(15 * decay + (7 if i % 2 == 0 else 3)))
        v_ask = max(1, int(15 * decay + (8 if i % 3 == 0 else 2)))
        bids.append([p_bid, v_bid])
        asks.append([p_ask, v_ask])

    spread = round(best_ask - best_bid, decimals)
    return {
        "bids": bids,
        "asks": asks,
        "spread": max(0.01, spread),
        "synthetic": True
    }


class MT5FeederClient:
    def __init__(self):
        self.gw_ws = None
        self.running = False
        self.send_queue = asyncio.Queue(maxsize=1000)
        self._mt5_ipc_lock = threading.RLock()
        self.tick_size = TICK_SIZE
        self.decimals = DECIMALS
        self.last_tick_msc = 0
        self._tick_cursor = None
        self._pending_ticks = deque()
        self.last_price = 0.0
        self.last_bid = 0.0
        self.last_ask = 0.0
        self.last_tpo_mtime = 0.0
        self.mt5_ready = False
        self.cached_historical_fps = None
        self.cached_b0_time = 0
        self.cached_active_bar_time = 0
        self.cached_end_states = {}
        self.cached_is_cfd_proxy = True
        self.last_full_fp_sync = 0.0
        self.logged_fp_first = False
        self.real_tick_stats = None
        self._last_hist_acc = 0
        self._last_hist_dedup = 0.0
        self._last_recovery_pushed = False
        self._tpo_invalid_notified = False
        self._last_depth_bid = 0.0
        self._last_depth_ask = 0.0
        self._last_depth_t = 0.0
        self._last_term_check_t = 0.0
        self._last_broker_connected = True
        # Dedup Istituzionale & Noise Filter State (TPO ADVANCED US500.mq5)
        self.raw_ticks_count = 0
        self.accepted_ticks_count = 0
        self.last_accepted_price = 0.0
        self.last_accepted_msc = 0
        self.last_accepted_flags = 0
        self.last_accepted_vol = 0
        self.last_accepted_dir_buy = True

    def init_mt5(self) -> bool:
        if not MT5_AVAILABLE:
            return False
        try:
            if not mt5.initialize():
                err = mt5.last_error()
                logger.warning(f"MT5 initialize fallito: {err}. Riprovo...")
                return False
            # Assicura selezione di US500 nel MarketWatch
            if not mt5.symbol_select(TARGET_SYMBOL, True):
                logger.warning(f"Impossibile selezionare il simbolo {TARGET_SYMBOL} in MT5!")
            try:
                mt5.market_book_add(TARGET_SYMBOL)
            except Exception:
                pass
            info = mt5.symbol_info(TARGET_SYMBOL)
            tick = mt5.symbol_info_tick(TARGET_SYMBOL)
            if info:
                ts = float(getattr(info, 'trade_tick_size', 0.0) or getattr(info, 'point', 0.0) or TICK_SIZE)
                if ts > 0.0:
                    self.tick_size = ts
                self.decimals = int(getattr(info, 'digits', DECIMALS) or DECIMALS)
                bid_val = float(tick.bid if (tick and tick.bid > 0) else info.bid)
                ask_val = float(tick.ask if (tick and tick.ask > 0) else info.ask)
                self.last_bid = round(bid_val, self.decimals)
                self.last_ask = round(ask_val, self.decimals)
                self.last_price = round(float(tick.last), self.decimals) if (tick and tick.last > 0) else self.last_bid
                logger.info(f"✅ MetaTrader 5 Connesso con Successo! Simbolo: {TARGET_SYMBOL} (Bid: {self.last_bid}, Ask: {self.last_ask}, TickSize: {self.tick_size})")
                self.mt5_ready = True
                return True
        except Exception as e:
            logger.error(f"Errore connessione MT5: {e}")
        return False

    async def run(self):
        self.running = True
        logger.info("========================================================")
        logger.info("   VOLUMATH NATIVE MT5 FEEDER v1.0 (US500 ESCLUSIVO)    ")
        logger.info("========================================================")

        while self.running:
            try:
                if not self.mt5_ready:
                    if not self.init_mt5():
                        await asyncio.sleep(2.0)
                        continue

                logger.info(f"Connessione a VoluMath Gateway su {GATEWAY_WS_URL}...")
                async with websockets.connect(GATEWAY_WS_URL) as ws:
                    self.gw_ws = ws
                    logger.info("🟢 Connesso al Gateway WebSocket locale (8888)!")

                    # Registrazione Feeder Ufficiale
                    reg_msg = {
                        "action": "register_feeder",
                        "token": os.environ.get("VOLUMATH_FEEDER_TOKEN", ""),
                        "source": "mt5",
                        "system": "MetaTrader 5 (IC Markets)",
                        "symbols": [TARGET_SYMBOL]
                    }
                    await ws.send(json.dumps(reg_msg))
                    terminal = mt5.terminal_info()
                    await ws.send(json.dumps({"action": "provider_status", "status": "connected" if terminal and getattr(terminal, 'connected', False) else "disconnected", "info": "Stato connessione broker MT5"}))

                    # Invia subito l'ultimo tick e depth disponibile
                    self._push_initial_state()

                    # Avvio loop concorrenti
                    sender_task = asyncio.create_task(self._sender_loop())
                    receiver_task = asyncio.create_task(self._receiver_loop())
                    tick_task = asyncio.create_task(self._mt5_tick_loop())
                    tpo_task = asyncio.create_task(self._tpo_monitor_loop())
                    m30_task = asyncio.create_task(self._m30_monitor_loop())

                    done, pending = await asyncio.wait(
                        [sender_task, receiver_task, tick_task, tpo_task, m30_task],
                        return_when=asyncio.FIRST_COMPLETED
                    )

                    for task in pending:
                        task.cancel()

            except (websockets.exceptions.ConnectionClosed, ConnectionRefusedError, OSError) as e:
                logger.warning(f"🟡 Connessione persa o server Gateway 8888 non attivo. Riprovo tra 2s... ({e})")
            except Exception as e:
                logger.error(f"🔴 Errore inaspettato nel client feeder: {e}", exc_info=True)
            finally:
                self.gw_ws = None
                await asyncio.sleep(2.0)

    def _push_initial_state(self):
        """Invia immediatamente lo stato consolidato di US500 non appena connesso."""
        try:
            term_info = mt5.terminal_info()
            if term_info is None or not getattr(term_info, 'connected', False):
                logger.warning("🟡 MT5 non connesso al broker: push iniziale tick saltato per evitare dati fittizi.")
                return
        except Exception:
            return

        market_is_closed = is_market_closed()

        bid = round(float(self.last_bid), DECIMALS) if self.last_bid > 0 else 0.0
        ask = round(float(self.last_ask), DECIMALS) if self.last_ask > 0 else 0.0

        # Recupera le barre M30 storiche reali (incluse tutte le 46 barre del venerdì a mercati chiusi)
        m30_data = self._fetch_m30_bars()

        # Determina il prezzo reale: a mercati aperti usa sempre il tick live; a mercati chiusi usa la chiusura M30
        p = bid
        if (market_is_closed or p <= 0.0) and m30_data and m30_data.get('bars') and len(m30_data['bars']) > 0:
            last_bar_close = m30_data['bars'][-1].get('close', 0.0)
            if last_bar_close > 0:
                p = last_bar_close

        # A cached quote or bar close is not a new trade: do not manufacture a
        # tick with a current timestamp, volume and buy side on reconnect.
        try:
            with self._mt5_ipc_lock:
                quote = mt5.symbol_info_tick(TARGET_SYMBOL)
            if quote and quote.time_msc > 0:
                quote_price = float(quote.last) if quote.last > 0 else float(quote.bid)
                if quote_price > 0:
                    self.send_queue.put_nowait({
                        "action": "feed_quote_snapshot", "symbol": TARGET_SYMBOL,
                        "price": quote_price, "bid": float(quote.bid), "ask": float(quote.ask),
                        "time": int(quote.time_msc),
                        "time_utc_candidate": broker_wall_ms_to_utc_ms(quote.time_msc, BROKER_TIMEZONE),
                        "broker_timezone": BROKER_TIMEZONE
                    })
        except Exception as e:
            logger.warning("Lettura quotazione iniziale MT5 fallita: %s", e)

        if not market_is_closed:
            self.send_queue.put_nowait({
                "action": "market_status",
                "symbol": TARGET_SYMBOL,
                "market_closed": False,
                "info": f"Mercato US500 LIVE (Prezzo: {p})"
            })
        else:
            # Notifica lo status market_closed al Gateway
            self.send_queue.put_nowait({
                "action": "market_status",
                "symbol": TARGET_SYMBOL,
                "market_closed": True,
                "info": f"Mercato chiuso (weekend) — Sessione Venerdì consolidata (Chiusura: {p})"
            })

        # Invia subito l'ultimo stato TPO disponibile da file
        try:
            initial_tpo_sent = False
            if os.path.exists(TPO_FILE_PATH):
                sessions = parse_tpo_sessions(TPO_FILE_PATH)
                if sessions and len(sessions) > 0:
                    tpo_init = {
                        "action": "feed_tpo",
                        "symbol": TARGET_SYMBOL,
                        "current": sessions[0],
                        "sessions": sessions,
                        "source_time_ms": int(os.path.getmtime(TPO_FILE_PATH) * 1000),
                        "market_closed": market_is_closed
                    }
                    self.send_queue.put_nowait(tpo_init)
                    initial_tpo_sent = True
                    self._tpo_invalid_notified = False
                    logger.info(f"📈 [Initial TPO Push] Sessione inviata: VPOC {sessions[0].get('vpoc')} | VAH {sessions[0].get('vah')} | VAL {sessions[0].get('val')}")
            if not initial_tpo_sent:
                self.send_queue.put_nowait({"action": "feed_tpo_unavailable"})
                self._tpo_invalid_notified = True
        except Exception as e:
            logger.debug(f"Errore push iniziale TPO: {e}")
            if not self.send_queue.full():
                self.send_queue.put_nowait({"action": "feed_tpo_unavailable"})
                self._tpo_invalid_notified = True

        # Invia subito le barre M30 reali di US500 da MT5
        if m30_data:
            self.send_queue.put_nowait(m30_data)
            logger.info(f"📊 [Initial M30 Push] {m30_data.get('count')} barre M30 reali trasmesse al Gateway.")

        # Feed depth: solo a mercati aperti
        if not market_is_closed and bid > 0:
            depth = build_depth_payload(bid, ask, TARGET_SYMBOL, decimals=self.decimals)
            initial_depth = {
                "action": "feed_depth",
                "symbol": TARGET_SYMBOL,
                "rawSymbol": TARGET_SYMBOL,
                "bids": depth["bids"],
                "asks": depth["asks"],
                "spread": depth["spread"],
                "synthetic": depth.get("synthetic", True)
            }
            self.send_queue.put_nowait(initial_depth)

    def _fetch_m30_bars(self) -> Optional[Dict[str, Any]]:
        """Recupera le barre M30 arricchite con il reale Order Flow Footprint da MT5."""
        if not mt5 or not self.mt5_ready:
            return None
        try:
            with self._mt5_ipc_lock:
                term_info = mt5.terminal_info()
                if term_info is None or not getattr(term_info, 'connected', False):
                    return None

                # Richiede le ultime 60 barre per catturare l'intera sessione (46-48 barre)
                rates = mt5.copy_rates_from_pos(TARGET_SYMBOL, mt5.TIMEFRAME_M30, 0, 60)
                if rates is None or len(rates) == 0:
                    return None

                t0 = time.time()

                # FILTRO DI SESSIONE REALE MT5:
                # Ancora la sessione esattamente a D1[-1].time (00:00 broker time) così i bracket_idx
                # coincidono 1:1 con le lettere TPO (A=00:00, C=01:00, Q=08:00 ...) di TPO ADVANCED US500.mq5.
                d1_rates = mt5.copy_rates_from_pos(TARGET_SYMBOL, mt5.TIMEFRAME_D1, 0, 2)
            if d1_rates is not None and len(d1_rates) > 0:
                session_start_ts = int(d1_rates[-1]['time'])
                today_indices = [idx for idx, r in enumerate(rates) if int(r['time']) >= session_start_ts]
                session_open = round(float(d1_rates[-1]['open']), self.decimals)
                prev_close = round(float(d1_rates[-2]['close']), self.decimals) if len(d1_rates) >= 2 else session_open
            else:
                last_r_t = int(rates[-1]['time'])
                session_start_ts = (last_r_t // 86400) * 86400
                today_indices = [idx for idx, r in enumerate(rates) if int(r['time']) >= session_start_ts]
                session_open = round(float(rates[today_indices[0]]['open']), self.decimals) if today_indices else 0.0
                prev_close = session_open

            if not today_indices:
                today_indices = [len(rates) - 1]
                session_start_ts = (int(rates[-1]['time']) // 86400) * 86400
                session_open = round(float(rates[today_indices[0]]['open']), self.decimals)
                prev_close = session_open

            b0_time = session_start_ts
            today_midnight_ts = session_start_ts
            active_bar_time = int(rates[-1]['time'])
            now_ts = time.time()
            step = PRICE_STEP

            # Periodic full reconciliation also captures late history updates to
            # already-closed brackets. The existing cache is replaced only on success.
            if (self.cached_historical_fps is None or self.cached_b0_time != b0_time or
                    now_ts - self.last_full_fp_sync >= FULL_FOOTPRINT_SYNC_SECONDS):
                start_dt = datetime.fromtimestamp(b0_time, timezone.utc)
                end_dt = datetime.fromtimestamp(active_bar_time + 1800, timezone.utc)
                with self._mt5_ipc_lock:
                    ticks = mt5.copy_ticks_range(TARGET_SYMBOL, start_dt, end_dt, mt5.COPY_TICKS_ALL)

                # None means an MT5 read error, not an empty session. Do not
                # cache it as a successful full synchronization: retry later.
                if ticks is None:
                    logger.warning("Footprint storico non disponibile da MT5; ritento al prossimo aggiornamento.")
                    return None

                full_state: Dict[str, Any] = {}
                fps, raw_cnt, acc_cnt = process_m30_ticks_institutional(ticks, b0_time, step, self.tick_size, out_state=full_state)
                self.cached_b0_time = b0_time
                self.cached_active_bar_time = active_bar_time
                self.last_full_fp_sync = now_ts
                self.cached_historical_fps = fps
                self.cached_end_states = full_state.get('end_states', {})
                self.cached_is_cfd_proxy = bool(full_state.get('is_cfd_proxy', True))
                dedup_hist_pct = round(((raw_cnt - acc_cnt) / max(1, raw_cnt)) * 100, 1)
                self._last_hist_acc = int(acc_cnt)
                self._last_hist_dedup = float(dedup_hist_pct)
                logger.info(f"📊 [Footprint MT5] Footprint storico inizializzato in {round((time.time()-t0)*1000, 1)}ms ({raw_cnt} tick analizzati, {acc_cnt} accettati, Dedup: {dedup_hist_pct}%, tick_size={self.tick_size}, cfd_proxy={self.cached_is_cfd_proxy}).")
            else:
                # 2) Sync incrementale M30: preserva esattamente lo stato del bracket precedente
                sync_start_time = active_bar_time
                if self.cached_active_bar_time and self.cached_active_bar_time < active_bar_time:
                    sync_start_time = max(b0_time, self.cached_active_bar_time)
                start_b_idx = max(0, int((sync_start_time - b0_time) // 1800))
                end_b_idx = min(47, int((active_bar_time - b0_time) // 1800))

                seed_state = None
                for prev_bi in range(start_b_idx - 1, -1, -1):
                    if prev_bi in self.cached_end_states:
                        seed_state = self.cached_end_states[prev_bi]
                        break

                range_start_dt = datetime.fromtimestamp(sync_start_time, timezone.utc)
                range_end_dt = datetime.fromtimestamp(active_bar_time + 1800, timezone.utc)
                with self._mt5_ipc_lock:
                    cur_ticks = mt5.copy_ticks_range(TARGET_SYMBOL, range_start_dt, range_end_dt, mt5.COPY_TICKS_ALL)
                if cur_ticks is None:
                    logger.warning("Aggiornamento tick M30 fallito; mantengo il punto di sincronizzazione precedente.")
                    return None
                if cur_ticks is not None and len(cur_ticks) > 0:
                    cur_state: Dict[str, Any] = {}
                    act_fps, _, _ = process_m30_ticks_institutional(cur_ticks, b0_time, step, self.tick_size, init_state=seed_state, out_state=cur_state)
                    self.cached_end_states.update(cur_state.get('end_states', {}))
                    if not cur_state.get('is_cfd_proxy', True):
                        self.cached_is_cfd_proxy = False
                    if self.cached_historical_fps:
                        for bi in range(start_b_idx, end_b_idx + 1):
                            if bi < len(act_fps) and act_fps[bi]:
                                self.cached_historical_fps[bi] = act_fps[bi]
                self.cached_active_bar_time = active_bar_time

            bars = []
            total_clusters = 0
            today_rates = [rates[idx] for idx in today_indices]
            today_high = round(float(max(r['high'] for r in today_rates)), self.decimals)
            today_low = round(float(min(r['low'] for r in today_rates)), self.decimals)

            for i in today_indices:
                r = rates[i]
                r_time = int(r['time'])
                bracket_idx = min(47, max(0, int((r_time - b0_time) // 1800)))
                fp = self.cached_historical_fps[bracket_idx] if (self.cached_historical_fps and 0 <= bracket_idx < len(self.cached_historical_fps)) else []
                total_clusters += len(fp)
                b_min = bracket_idx * 30
                bar_buy = sum(int(c.get('b', 0) or 0) for c in fp)
                bar_sell = sum(int(c.get('s', 0) or 0) for c in fp)
                bar_delta = bar_buy - bar_sell
                bar_inst_delta = sum(int(c.get('id', 0) or 0) for c in fp)
                bar_raw_delta = sum(int(c.get('rd', 0) or 0) for c in fp)
                bars.append({
                    "time": r_time,
                    "bracket_idx": bracket_idx,
                    "bracket_label": f"{b_min // 60:02d}:{b_min % 60:02d}",
                    "open": round(float(r['open']), self.decimals),
                    "high": round(float(r['high']), self.decimals),
                    "low": round(float(r['low']), self.decimals),
                    "close": round(float(r['close']), self.decimals),
                    "vol": int(r['tick_volume']),
                    "fp_vol": int(bar_buy + bar_sell),
                    "buy_vol": int(bar_buy),
                    "sell_vol": int(bar_sell),
                    "delta": int(bar_delta),
                    "inst_delta": int(bar_inst_delta),
                    "raw_delta": int(bar_raw_delta),
                    "footprint": fp
                })

            t_elapsed = time.time() - t0
            real_buy = sum(b['buy_vol'] for b in bars)
            real_sell = sum(b['sell_vol'] for b in bars)
            real_vol = real_buy + real_sell
            real_inst_d = sum(b['inst_delta'] for b in bars)
            real_raw_d = sum(b['raw_delta'] for b in bars)
            cur_brk_delta = bars[-1]['delta'] if bars else 0

            # Peak Row Wall per livello prezzo (coerente con SESSION WALL corretto di MQL5)
            row_agg: Dict[float, List[int]] = {}
            for b in bars:
                for c in (b.get('footprint') or []):
                    rp = float(c['p'])
                    entry = row_agg.get(rp)
                    if entry is None:
                        row_agg[rp] = [int(c.get('v', 0) or 0), int(c.get('d', 0) or 0)]
                    else:
                        entry[0] += int(c.get('v', 0) or 0)
                        entry[1] += int(c.get('d', 0) or 0)
            peak_wall = 0
            peak_wall_dom = 50.0
            if row_agg:
                best_v, best_d = max(row_agg.values(), key=lambda x: abs(x[1]))
                peak_wall = int(best_d)
                dom_side = (best_v + best_d) / 2.0 if best_d >= 0 else (best_v - best_d) / 2.0
                peak_wall_dom = round((dom_side / max(1, best_v)) * 100.0, 1)

            if real_vol > 0:
                self.real_tick_stats = {
                    "delta": int(real_buy - real_sell),
                    "vol": int(real_vol),
                    "buy": int(real_buy),
                    "sell": int(real_sell),
                    "inst_delta": int(real_inst_d),
                    "raw_delta": int(real_raw_d),
                    "cur_bracket_delta": int(cur_brk_delta),
                    "wall": int(peak_wall),
                    "wall_dom": float(peak_wall_dom),
                    "is_cfd_proxy": bool(self.cached_is_cfd_proxy),
                    "session_open": float(session_open),
                    "prev_close": float(prev_close),
                    "dedup": float(getattr(self, '_last_hist_dedup', 0.1) or 0.1),
                    "intensity": round(real_vol / max(1, int(getattr(self, '_last_hist_acc', 0) or real_vol)), 1),
                }
            if not self.logged_fp_first:
                logger.info(f"📊 [Real Footprint Sync] {len(bars)} barre M30 odierne arricchite con {total_clusters} cluster reali da MT5 (High: {today_high}, Low: {today_low}, Open: {session_open})")
                self.logged_fp_first = True

            return {
                "action": "feed_m30_bars",
                "symbol": TARGET_SYMBOL,
                "timeframe": "M30",
                "count": len(bars),
                "total_clusters": total_clusters,
                "session_high": today_high,
                "session_low": today_low,
                "session_open": session_open,
                "prev_close": prev_close,
                "is_cfd_proxy": bool(self.cached_is_cfd_proxy),
                "today_midnight": today_midnight_ts,
                "bars": bars
            }
        except Exception as e:
            logger.debug(f"Errore recupero barre M30: {e}")
        return None


    async def _sender_loop(self):
        while self.running and self.gw_ws:
            msg = await self.send_queue.get()
            try:
                await self.gw_ws.send(json.dumps(msg))
            except Exception as e:
                logger.debug(f"Errore invio messaggio su ws: {e}")
                break
            finally:
                self.send_queue.task_done()

    async def _receiver_loop(self):
        while self.running and self.gw_ws:
            try:
                msg_raw = await self.gw_ws.recv()
                msg = json.loads(msg_raw)
                logger.debug(f"Messaggio ricevuto dal Gateway: {msg.get('action') or msg.get('type')}")
            except Exception:
                break

    async def _mt5_tick_loop(self):
        """Loop ad alta frequenza (25ms) per campionare tick e book MT5 su US500. ZERO TICK FINTI / ZERO MOVIMENTO OFFLINE."""
        logger.info(f"🚀 Avvio flusso tick ad alta frequenza per {TARGET_SYMBOL}...")
        last_heartbeat = 0.0
        broker_was_connected = True
        market_closed_logged = False
        last_published_market_closed = None

        while self.running and self.gw_ws:
            try:
                # ── 0. WEEKEND / MARKET CLOSED GUARD — BLOCCO ASSOLUTO + SYNC GATEWAY ──
                closed_now = is_market_closed()
                if last_published_market_closed is None or closed_now != last_published_market_closed:
                    last_published_market_closed = closed_now
                    try:
                        self.send_queue.put_nowait({
                            "action": "market_status",
                            "symbol": TARGET_SYMBOL,
                            "market_closed": closed_now,
                            "status": "closed" if closed_now else "open",
                            "info": "Mercato chiuso (Weekend / Pausa giornaliera)" if closed_now else "Mercato US500 LIVE",
                            "time": int(time.time() * 1000),
                        })
                    except Exception:
                        pass

                if closed_now:
                    self._tick_cursor = None
                    self._pending_ticks.clear()
                    now = time.time()
                    if not market_closed_logged:
                        logger.info("🔴 [WEEKEND GUARD] Mercato CHIUSO — flusso tick sospeso. Zero tick emessi.")
                        market_closed_logged = True
                    # Invia solo ping keepalive ogni 30s, nessun feed_tick
                    if now - last_heartbeat >= 30.0:
                        last_heartbeat = now
                        if not self.send_queue.full():
                            self.send_queue.put_nowait({"action": "ping", "time": int(now * 1000)})
                    await asyncio.sleep(5.0)
                    continue
                else:
                    if market_closed_logged:
                        logger.info("🟢 [WEEKEND GUARD] Mercato APERTO — ripristino flusso tick live.")
                        market_closed_logged = False

                # ── 1. VERIFICA CONNESSIONE MT5 AL BROKER (cached 1.5s, evita IPC 50Hz) ──
                now = time.time()
                if (now - getattr(self, '_last_term_check_t', 0.0)) >= 1.5 or not self._last_broker_connected:
                    self._last_term_check_t = now
                    try:
                        with self._mt5_ipc_lock:
                            term_info = mt5.terminal_info()
                            if term_info is None:
                                mt5.initialize()
                                term_info = mt5.terminal_info()
                        is_broker_connected = (term_info is not None and getattr(term_info, 'connected', False))
                    except Exception:
                        is_broker_connected = False
                    self._last_broker_connected = is_broker_connected
                else:
                    is_broker_connected = self._last_broker_connected

                if not is_broker_connected:
                    if broker_was_connected:
                        broker_was_connected = False
                        logger.warning("🔴 MetaTrader 5 DISCONNESSO DAL BROKER! Sospensione immediata flusso tick.")
                        if not self.send_queue.full():
                            self.send_queue.put_nowait({
                                "action": "provider_status",
                                "provider": "icmarkets_mt5",
                                "status": "disconnected",
                                "connected": False,
                                "info": "MetaTrader 5 terminal disconnesso dal broker"
                            })
                    await asyncio.sleep(1.0)
                    continue
                else:
                    if not broker_was_connected:
                        broker_was_connected = True
                        logger.info("🟢 MetaTrader 5 RICONNESSO AL BROKER! Ripristino flusso live...")
                        self.init_mt5()
                        if not self.send_queue.full():
                            self.send_queue.put_nowait({
                                "action": "provider_status",
                                "provider": "icmarkets_mt5",
                                "status": "connected",
                                "connected": True,
                                "info": "MetaTrader 5 connesso con successo al broker"
                            })
                        self._push_initial_state()

                # Legge lo storico incrementale MT5: non soltanto l'ultima quote.
                # All'avvio si fissa un punto di partenza senza reinviare lo storico.
                if self._tick_cursor is None:
                    with self._mt5_ipc_lock:
                        latest = mt5.symbol_info_tick(TARGET_SYMBOL)
                        if latest and latest.time_msc > 0:
                            start = datetime.fromtimestamp(latest.time_msc / 1000, timezone.utc)
                            baseline = mt5.copy_ticks_range(TARGET_SYMBOL, start, start + timedelta(seconds=1), mt5.COPY_TICKS_ALL)
                        else:
                            baseline = None
                    if not latest or latest.time_msc <= 0 or baseline is None:
                        await asyncio.sleep(0.1)
                        continue
                    count = sum(1 for record in baseline if int(record['time_msc']) == latest.time_msc)
                    self._tick_cursor = TickCursor(latest.time_msc, count)
                if not self._pending_ticks:
                    with self._mt5_ipc_lock:
                        latest = mt5.symbol_info_tick(TARGET_SYMBOL)
                        window = tick_query_window(self._tick_cursor.timestamp_ms, int(latest.time_msc)) if latest else None
                        if window:
                            start, end = window
                            records = mt5.copy_ticks_range(TARGET_SYMBOL, start, end, mt5.COPY_TICKS_ALL)
                        else:
                            records = []
                    if records is None:
                        logger.warning("Lettura incrementale tick MT5 fallita: %s", mt5.last_error())
                        await asyncio.sleep(0.5)
                        continue
                    self._pending_ticks.extend(self._tick_cursor.take_new(records))
                now = time.time()
                if not self._pending_ticks:
                    # Invia unicamente un ping di keepalive di rete se necessario, MA ZERO FEED_TICK
                    if now - last_heartbeat >= 3.0:
                        last_heartbeat = now
                        if not self.send_queue.full():
                            self.send_queue.put_nowait({"action": "ping", "time": int(now * 1000)})
                    await asyncio.sleep(0.035)
                    continue

                record = self._pending_ticks.popleft()
                tick = SimpleNamespace(**{name: record[name].item() for name in record.dtype.names})
                # ── 3. ELABORAZIONE ESCLUSIVA DI NUOVI TICK REALI ──
                self.last_tick_msc = tick.time_msc
                last_heartbeat = now
                bid_f = round(float(tick.bid), DECIMALS)
                ask_f = round(float(tick.ask), DECIMALS)

                flags = int(tick.flags)
                raw_vol = int(tick.volume_real if tick.volume_real > 0 else tick.volume)
                has_buy = (flags & 32) != 0
                has_sell = (flags & 64) != 0

                # Determinazione prezzo battuto coerente con MQL5 & batch M30 (niente salti su ask_f durante jitter spread)
                if tick.last > 0:
                    trade_p = round(float(tick.last), DECIMALS)
                else:
                    trade_p = bid_f if bid_f > 0.0 else ask_f

                self.last_bid = bid_f
                self.last_ask = ask_f
                self.last_price = trade_p

                # Dedup Istituzionale & Noise Filter (TPO ADVANCED US500.mq5)
                self.raw_ticks_count += 1
                is_exact_dup = (trade_p == self.last_accepted_price and
                                tick.time_msc == self.last_accepted_msc and
                                flags == self.last_accepted_flags and
                                raw_vol == self.last_accepted_vol)
                is_passive_empty = (trade_p == self.last_accepted_price and
                                    not has_buy and not has_sell and raw_vol == 0)

                if (is_exact_dup and not (has_buy or has_sell or raw_vol > 0)) or is_passive_empty:
                    continue

                self.accepted_ticks_count += 1

                # Calibrazione volume lineare coerente con TPO ADVANCED US500.mq5 & process_m30_ticks_institutional
                v, is_cfd_proxy = compute_cfd_flow_weight(
                    trade_p, self.last_accepted_price, raw_vol, flags, float(tick.last), self.tick_size, DECIMALS
                )

                # Direzionalità Order Flow
                if has_buy:
                    side = "buy"
                    self.last_accepted_dir_buy = True
                elif has_sell:
                    side = "sell"
                    self.last_accepted_dir_buy = False
                else:
                    if trade_p > self.last_accepted_price and self.last_accepted_price > 0.0:
                        side = "buy"
                        self.last_accepted_dir_buy = True
                    elif trade_p < self.last_accepted_price and self.last_accepted_price > 0.0:
                        side = "sell"
                        self.last_accepted_dir_buy = False
                    else:
                        side = "buy" if self.last_accepted_dir_buy else "sell"

                self.last_accepted_price = trade_p
                self.last_accepted_msc = tick.time_msc
                self.last_accepted_flags = flags
                self.last_accepted_vol = raw_vol

                dedup_pct = round(((self.raw_ticks_count - self.accepted_ticks_count) / max(1, self.raw_ticks_count)) * 100.0, 1)

                tick_msg = {
                    "action": "feed_tick",
                    "symbol": TARGET_SYMBOL,
                    "rawSymbol": TARGET_SYMBOL,
                    "price": trade_p,
                    "last": trade_p,
                    "bid": tick.bid,
                    "ask": tick.ask,
                    "vol": v,
                    "side": side,
                    "is_cfd_proxy": is_cfd_proxy,
                    "dedup_pct": dedup_pct,
                    "tickSize": self.tick_size,
                    "time": tick.time_msc if tick.time_msc > 0 else int(now * 1000)
                }
                tick_msg['time_utc_candidate'] = broker_wall_ms_to_utc_ms(tick.time_msc, BROKER_TIMEZONE)
                tick_msg['broker_timezone'] = BROKER_TIMEZONE
                await self.send_queue.put(tick_msg)

                # Profondità Level 2: emette solo su variazione reale Bid/Ask o refresh >= 0.5s
                if bid_f != self._last_depth_bid or ask_f != self._last_depth_ask or (now - self._last_depth_t) >= 0.5:
                    self._last_depth_bid = bid_f
                    self._last_depth_ask = ask_f
                    self._last_depth_t = now
                    depth_payload = build_depth_payload(tick.bid, tick.ask, TARGET_SYMBOL, decimals=self.decimals)
                    depth_msg = {
                        "action": "feed_depth",
                        "symbol": TARGET_SYMBOL,
                        "rawSymbol": TARGET_SYMBOL,
                        "bids": depth_payload["bids"],
                        "asks": depth_payload["asks"],
                        "spread": depth_payload["spread"],
                        "synthetic": depth_payload.get("synthetic", True)
                    }
                    if not self.send_queue.full():
                        self.send_queue.put_nowait(depth_msg)

                if not self._pending_ticks:
                    await asyncio.sleep(0.02)

            except Exception as e:
                logger.debug(f"Eccezione nel tick loop: {e}")
                await asyncio.sleep(0.1)

    async def _tpo_monitor_loop(self):
        """Monitora il file TPO_DATA_US500.txt ogni 500ms e invia aggiornamenti profilo al Gateway."""
        logger.info(f"📊 Monitor TPO attivo per: {TPO_FILE_PATH}")
        while self.running and self.gw_ws:
            try:
                # WEEKEND GUARD: a mercati chiusi non refreshare il profilo TPO live
                if is_market_closed():
                    await asyncio.sleep(10.0)
                    continue

                if os.path.exists(TPO_FILE_PATH):
                    mtime = os.path.getmtime(TPO_FILE_PATH)
                    now_t = time.time()
                    rt = self.real_tick_stats
                    need_immediate_recovery = bool(rt and rt.get('vol', 0) > 0 and not self._last_recovery_pushed)
                    # Invia su cambio mtime OPPURE quando diventa disponibile il tick-recovery OPPURE ogni 10s
                    if mtime > self.last_tpo_mtime or need_immediate_recovery or (now_t - getattr(self, '_last_tpo_push_t', 0)) >= 10.0:
                        sessions = await asyncio.to_thread(parse_tpo_sessions, TPO_FILE_PATH)
                        if sessions and len(sessions) > 0:
                            cur = sessions[0]
                            raw_blob = " ".join(str(x) for x in (cur.get('raw_lines') or []))
                            no_tick_data = ('NO TICK DATA' in raw_blob.upper())
                            cur_int = float(cur.get('intensity', 0) or 0)
                            cur_vol = int(cur.get('total_vol', 0) or 0)
                            cur_delta = int(cur.get('delta', 0) or 0)
                            rt_vol = int(rt.get('vol', 0) or 0) if rt else 0
                            rt_delta = int(rt.get('delta', 0) or 0) if rt else 0
                            corrupt_inc = bool(
                                rt and rt_vol > 0 and (
                                    cur_int > 50.0 or
                                    abs(cur_delta - rt_delta) > max(250, int(rt_vol * 0.005)) or
                                    abs(cur_vol - rt_vol) > max(500, int(rt_vol * 0.05))
                                )
                            )
                            if rt:
                                cur['is_cfd_proxy'] = bool(rt.get('is_cfd_proxy', True))
                                if rt.get('session_open'): cur['session_open'] = rt['session_open']
                                if rt.get('prev_close'): cur['prev_close'] = rt['prev_close']
                                if 'inst_delta' in rt: cur['inst_delta'] = rt['inst_delta']
                                if 'raw_delta' in rt: cur['raw_delta'] = rt['raw_delta']
                            if (no_tick_data or corrupt_inc) and rt and rt_vol > 0:
                                cur['delta'] = rt['delta']
                                if 'delta' not in cur['_source_fields']:
                                    cur['_source_fields'].append('delta')
                                cur['total_vol'] = rt['vol']
                                cur['press_buy'] = rt['buy']
                                cur['press_sell'] = rt['sell']
                                cur['wall'] = rt.get('wall', 0)
                                cur['wall_dom'] = rt.get('wall_dom', 50.0)
                                brk_d = int(rt.get('cur_bracket_delta', 0) or 0)
                                brk_tag = '[BUYERS IN PUSH]' if brk_d > 0 else ('[SELLERS IN PUSH]' if brk_d < 0 else '[NEUTRAL]')
                                brk_hdr = re.match(r'^(\[TPO\s+[A-Za-z]+\])', str(cur.get('live_bracket') or ''))
                                brk_prefix = brk_hdr.group(1) if brk_hdr else '[TPO LIVE]'
                                cur['live_bracket'] = f"{brk_prefix}: {brk_d:+d} Net Delta {brk_tag}"
                                cur['dedup'] = rt['dedup']
                                cur['intensity'] = rt['intensity']
                                cur['no_tick_fallback_repaired'] = True
                                cur['extreme_trap'] = '[NONE] @ 0.00 D0 [NO EXTREME TRAP]'
                                eff_v = int(cur.get('effort', 0) or 0)
                                res_v = int(cur.get('result', 0) or 0)
                                if eff_v > 0 and res_v > 0 and (eff_v / max(1, res_v)) >= 1.25 and rt['delta'] != 0:
                                    repaired_evr = 'PASSIVE BUYING [BULLISH DIVERGENCE]' if rt['delta'] < 0 else 'PASSIVE SELLING [BEARISH DIVERGENCE]'
                                    cur['evr'] = repaired_evr
                                    cur['evr_sensor'] = repaired_evr
                                    cur['order_flow'] = repaired_evr
                                elif corrupt_inc:
                                    raw_evr = str(cur.get('evr_sensor') or cur.get('evr') or '')
                                    up_evr = raw_evr.upper()
                                    if ('PASSIVE BUYING' in up_evr and rt['delta'] >= 0) or ('PASSIVE SELLING' in up_evr and rt['delta'] <= 0) or not raw_evr:
                                        if eff_v > 110 and res_v > 115:
                                            evr_lbl = 'Confirmed Trend Expansion'
                                        elif eff_v < 85 and res_v > 115:
                                            evr_lbl = 'Air Pocket / Thin Liquidity'
                                        elif eff_v < 70 and res_v < 85:
                                            evr_lbl = 'No Demand / Low Interest'
                                        else:
                                            evr_lbl = 'Neutral / Balancing'
                                    else:
                                        evr_lbl = raw_evr
                                    cur['evr'] = evr_lbl
                                    cur['evr_sensor'] = evr_lbl
                                    cur['order_flow'] = f"{evr_lbl} {brk_tag}"
                                if isinstance(cur.get('raw_lines'), list):
                                    cur['raw_lines'] = [
                                        (f"| LIVE BRACKET {cur['live_bracket']}" if 'LIVE BRACKET' in str(rl)
                                         else (f"| EXTREME TRAP: {cur['extreme_trap']}" if 'EXTREME TRAP:' in str(rl)
                                         else (f"| ORDER FLOW REGIME: {cur['order_flow']}" if 'ORDER FLOW REGIME:' in str(rl)
                                         else (f"| SESSION WALL: {cur['wall']}  [dom: {cur['wall_dom']}%]" if 'SESSION WALL:' in str(rl)
                                         else (f"| SESSION FLOW: {cur['delta']:+d} Net Delta" if 'SESSION FLOW:' in str(rl)
                                         else rl)))))
                                        for rl in cur['raw_lines']
                                    ]
                                if not self._last_recovery_pushed:
                                    reason = "NO TICK DATA" if no_tick_data else f"riallineamento tick (MQL5 D={cur_delta} vs MT5 D={rt_delta:+d})"
                                    logger.info(f"🛡️ [Tick Recovery] {reason}: ripristinato Flow lineare MT5 ({rt['delta']:+d}, Vol {rt['vol']}).")
                                self._last_recovery_pushed = True
                            elif not no_tick_data and not corrupt_inc:
                                self._last_recovery_pushed = False
                            self.last_tpo_mtime = mtime
                            self._last_tpo_push_t = now_t
                            tpo_msg = {
                                "action": "feed_tpo",
                                "symbol": TARGET_SYMBOL,
                                "current": cur,
                                "sessions": sessions,
                                "source_time_ms": int(mtime * 1000)
                            }
                            if not self.send_queue.full():
                                self.send_queue.put_nowait(tpo_msg)
                                self._tpo_invalid_notified = False
                        elif not self._tpo_invalid_notified:
                            await self.send_queue.put({"action": "feed_tpo_unavailable"})
                            self._tpo_invalid_notified = True
                elif not self._tpo_invalid_notified:
                    await self.send_queue.put({"action": "feed_tpo_unavailable"})
                    self._tpo_invalid_notified = True
                await asyncio.sleep(0.5)
            except Exception as e:
                logger.debug(f"Eccezione monitor TPO: {e}")
                await asyncio.sleep(1.0)

    async def _m30_monitor_loop(self):
        """Monitora e invia periodicamente (ogni 2.5s) le barre M30 reali per aggiornare i bracket TPO."""
        logger.info(f"📊 Flusso barre M30 reali attivo per {TARGET_SYMBOL}...")
        logged_first = False
        while self.running and self.gw_ws:
            try:
                # WEEKEND GUARD: a mercati chiusi non ricalcolare footprint M30
                if is_market_closed():
                    await asyncio.sleep(30.0)
                    continue

                m30_data = await asyncio.to_thread(self._fetch_m30_bars)
                if m30_data and not self.send_queue.full():
                    self.send_queue.put_nowait(m30_data)
                    if not logged_first:
                        logger.info(f"📊 [M30 Sync] {m30_data.get('count')} barre M30 reali trasmesse al Gateway.")
                        logged_first = True
                await asyncio.sleep(4.0)
            except Exception as e:
                logger.debug(f"Eccezione loop M30: {e}")
                await asyncio.sleep(4.0)

    def stop(self):
        self.running = False
        try:
            if mt5:
                mt5.market_book_release(TARGET_SYMBOL)
                mt5.shutdown()
        except Exception:
            pass
        logger.info("Feeder MT5 arrestato con successo.")


def main():
    feeder = MT5FeederClient()
    try:
        asyncio.run(feeder.run())
    except KeyboardInterrupt:
        feeder.stop()
        sys.exit(0)


if __name__ == '__main__':
    main()
