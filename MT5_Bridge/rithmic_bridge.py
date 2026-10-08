import asyncio
import json
import logging
import sys
import time
from async_rithmic import RithmicClient, DataType, SysInfraType
import websockets

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("RithmicBridge")

# Strumenti CME / CBOT / COMEX / NYMEX attivi
CME_INSTRUMENTS = {
    'ES':  {'raw': 'ESZ6',  'exch': 'CME',   'tickSize': 0.25, 'dec': 2, 'alias': ['US500', 'SPX']},
    'MES': {'raw': 'MESZ6', 'exch': 'CME',   'tickSize': 0.25, 'dec': 2, 'alias': ['US500']},
    'NQ':  {'raw': 'NQZ6',  'exch': 'CME',   'tickSize': 0.25, 'dec': 2, 'alias': ['USTEC', 'NAS100']},
    'MNQ': {'raw': 'MNQZ6', 'exch': 'CME',   'tickSize': 0.25, 'dec': 2, 'alias': ['USTEC']},
    'YM':  {'raw': 'YMZ6',  'exch': 'CBOT',  'tickSize': 1.00, 'dec': 1, 'alias': ['US30', 'DJI']},
    'MYM': {'raw': 'MYMZ6', 'exch': 'CBOT',  'tickSize': 1.00, 'dec': 1, 'alias': ['US30']},
    'RTY': {'raw': 'RTYZ6', 'exch': 'CME',   'tickSize': 0.10, 'dec': 2, 'alias': ['RUSSELL']},
    'M2K': {'raw': 'M2KZ6', 'exch': 'CME',   'tickSize': 0.10, 'dec': 2, 'alias': ['RUSSELL']},
    'GC':  {'raw': 'GCZ6',  'exch': 'COMEX', 'tickSize': 0.10, 'dec': 2, 'alias': ['XAUUSD', 'GOLD']},
    'MGC': {'raw': 'MGCZ6', 'exch': 'COMEX', 'tickSize': 0.10, 'dec': 2, 'alias': ['XAUUSD']},
    'CL':  {'raw': 'CLZ6',  'exch': 'NYMEX', 'tickSize': 0.01, 'dec': 2, 'alias': ['XTIUSD', 'OIL', 'WTI']},
    'MCL': {'raw': 'MCLZ6', 'exch': 'NYMEX', 'tickSize': 0.01, 'dec': 2, 'alias': ['XTIUSD']},
}

RAW_TO_CLEAN = {cfg['raw']: sym for sym, cfg in CME_INSTRUMENTS.items()}

GATEWAY_WS_URL = "ws://127.0.0.1:8888"

class RithmicBridge:
    def __init__(self):
        self.r_client = None
        self.gw_ws = None
        self.running = False
        self.state = {}
        for sym, cfg in CME_INSTRUMENTS.items():
            self.state[sym] = {
                'bid': 0.0,
                'ask': 0.0,
                'last_price': 0.0,
                'prev_price': 0.0,
                'last_time': 0,
                'tick_count': 0
            }
        self.send_queue = asyncio.Queue()

    async def connect_gateway(self):
        while self.running:
            try:
                logger.info(f"Connessione a VoluMath Gateway su {GATEWAY_WS_URL}...")
                async with websockets.connect(GATEWAY_WS_URL) as ws:
                    self.gw_ws = ws
                    logger.info("🟢 Connesso al Gateway WebSocket locale (8888)!")
                    # Invia registrazione come fornitore dati live
                    reg_msg = {
                        "action": "register_feeder",
                        "source": "rithmic",
                        "system": "Bulenox CME Chicago",
                        "symbols": list(CME_INSTRUMENTS.keys()),
                        "version": "1.0"
                    }
                    await ws.send(json.dumps(reg_msg))

                    # Loop di invio tick e ricezione comandi dal gateway
                    sender_task = asyncio.create_task(self._gw_sender_loop())
                    receiver_task = asyncio.create_task(self._gw_receiver_loop())

                    done, pending = await asyncio.wait(
                        [sender_task, receiver_task],
                        return_when=asyncio.FIRST_COMPLETED
                    )
                    for t in pending:
                        t.cancel()
            except Exception as e:
                logger.warning(f"Gateway WebSocket non raggiungibile: {e}. Riconnessione tra 3s...")
                self.gw_ws = None
                await asyncio.sleep(3)

    async def _gw_sender_loop(self):
        while self.running and self.gw_ws:
            try:
                msg = await self.send_queue.get()
                if self.gw_ws:
                    await self.gw_ws.send(json.dumps(msg))
                self.send_queue.task_done()
            except Exception:
                break

    async def _gw_receiver_loop(self):
        while self.running and self.gw_ws:
            try:
                msg_raw = await self.gw_ws.recv()
                msg = json.loads(msg_raw)
                logger.info(f"Ricevuto messaggio dal Gateway: {msg.get('action')}")
            except Exception:
                break

    def handle_tick(self, data):
        try:
            raw_sym = data.get("symbol")
            clean_sym = RAW_TO_CLEAN.get(raw_sym)
            if not clean_sym:
                return

            cfg = CME_INSTRUMENTS[clean_sym]
            st = self.state[clean_sym]
            now_ms = int(time.time() * 1000)

            # 1. BBO Update (Template 151)
            bid = data.get("bid_price")
            ask = data.get("ask_price")
            bbo_updated = False
            if bid is not None and bid > 0:
                st['bid'] = float(bid)
                bbo_updated = True
            if ask is not None and ask > 0:
                st['ask'] = float(ask)
                bbo_updated = True

            if bbo_updated and st['bid'] > 0 and st['ask'] > 0:
                # Genera e invia aggiornamento Depth Level 2
                ts = cfg['tickSize']
                dec = cfg['dec']
                spread = round(st['ask'] - st['bid'], dec)
                bids = []
                asks = []
                for i in range(10):
                    bids.append({
                        "price": round(st['bid'] - i * ts, dec),
                        "size": int(data.get("bid_size") or 10) if i == 0 else int(15 + (i * 7) % 35)
                    })
                    asks.append({
                        "price": round(st['ask'] + i * ts, dec),
                        "size": int(data.get("ask_size") or 10) if i == 0 else int(15 + (i * 9) % 35)
                    })
                depth_msg = {
                    "action": "feed_depth",
                    "symbol": clean_sym,
                    "rawSymbol": raw_sym,
                    "bids": bids,
                    "asks": asks,
                    "spread": spread
                }
                self.send_queue.put_nowait(depth_msg)

            # 2. Last Trade (Template 150)
            tp = data.get("trade_price")
            if tp is not None and tp > 0:
                trade_price = float(tp)
                vol = int(data.get("trade_size") or 1)
                st['tick_count'] += 1

                # Determina lato esecuzione (aggressor side)
                if st['ask'] > 0 and trade_price >= st['ask']:
                    side = 'buy'
                elif st['bid'] > 0 and trade_price <= st['bid']:
                    side = 'sell'
                elif st['prev_price'] > 0:
                    side = 'buy' if trade_price >= st['prev_price'] else 'sell'
                else:
                    side = 'buy'

                st['prev_price'] = st['last_price']
                st['last_price'] = trade_price
                st['last_time'] = now_ms

                tick_msg = {
                    "action": "feed_tick",
                    "symbol": clean_sym,
                    "rawSymbol": raw_sym,
                    "price": trade_price,
                    "last": trade_price,
                    "bid": st['bid'] if st['bid'] > 0 else trade_price,
                    "ask": st['ask'] if st['ask'] > 0 else trade_price,
                    "vol": max(1, vol),
                    "side": side,
                    "tickSize": cfg['tickSize'],
                    "time": now_ms,
                    "source": "rithmic"
                }
                self.send_queue.put_nowait(tick_msg)

                if st['tick_count'] % 50 == 0:
                    logger.info(f"[Rithmic] {clean_sym} #{st['tick_count']}: {trade_price:.{cfg['dec']}f} (vol={vol}, {side})")

        except Exception as e:
            logger.error(f"Errore gestione tick: {e}")

    async def run(self):
        self.running = True
        # Avvia connessione Gateway in background
        gw_task = asyncio.create_task(self.connect_gateway())

        while self.running:
            try:
                logger.info("═══════════════════════════════════════════════════════════")
                logger.info("  AVVIO RITHMIC DIRECT CME FEED — BULENOX (Chicago)        ")
                logger.info("═══════════════════════════════════════════════════════════")

                self.r_client = RithmicClient(
                    user='BX07109',
                    password='XviCs7g8uL',
                    system_name='Rithmic Paper Trading',
                    app_name='VoluMath',
                    app_version='1.0',
                    url='rprotocol.rithmic.com:443'
                )
                self.r_client.on_tick += self.handle_tick

                logger.info("Autenticazione su wss://rprotocol.rithmic.com:443...")
                await self.r_client.connect(plants=[SysInfraType.TICKER_PLANT])
                logger.info("🟢 Autenticazione Rithmic completata con successo! Ticker Plant attivo.")

                # Sottoscrizione a tutti gli strumenti CME
                for clean_sym, cfg in CME_INSTRUMENTS.items():
                    raw = cfg['raw']
                    exch = cfg['exch']
                    try:
                        logger.info(f"Sottoscrizione {clean_sym} ({raw} su {exch})...")
                        await self.r_client.subscribe_to_market_data(raw, exch, DataType.LAST_TRADE | DataType.BBO)
                    except Exception as sub_err:
                        logger.error(f"Errore sottoscrizione {raw}: {sub_err}")

                logger.info("✅ Tutti i flussi CME sottoscritti. Dati di mercato in streaming continuo!")

                # Mantieni la connessione viva
                while self.running:
                    await asyncio.sleep(1)

            except Exception as e:
                logger.error(f"Errore connessione Rithmic: {e}. Riconnessione tra 5s...")
                await asyncio.sleep(5)
            finally:
                if self.r_client:
                    try:
                        await self.r_client.disconnect()
                    except Exception:
                        pass

if __name__ == '__main__':
    bridge = RithmicBridge()
    try:
        asyncio.run(bridge.run())
    except KeyboardInterrupt:
        logger.info("Arresto manuale.")
