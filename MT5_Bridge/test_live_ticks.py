import asyncio
from async_rithmic import RithmicClient, DataType, SysInfraType

async def main():
    client = RithmicClient(
        user='BX07109',
        password='XviCs7g8uL',
        system_name='Rithmic Paper Trading',
        app_name='VoluMath',
        app_version='1.0',
        url='rprotocol.rithmic.com:443'
    )

    tick_count = 0
    def handle_tick(data):
        nonlocal tick_count
        tick_count += 1
        sym = data.get("symbol")
        tp = data.get("trade_price")
        sz = data.get("trade_size")
        bp = data.get("bid_price")
        ap = data.get("ask_price")
        dt = data.get("datetime")
        dtype = data.get("data_type")
        print(f"[{dtype.name if hasattr(dtype, 'name') else dtype}] #{tick_count} {sym} -> Trade={tp} (sz={sz}) Bid={bp} Ask={ap} @ {dt}")

    client.on_tick += handle_tick

    print("Connecting client with TICKER_PLANT...")
    await client.connect(plants=[SysInfraType.TICKER_PLANT])
    print("Connected and logged in to Rithmic Ticker Plant!")

    # Subscribe to CME contracts
    # Let's test standard CME symbols
    symbols = ['ESZ4', 'NQZ4', 'MESZ4', 'MNQZ4', 'ESZ24', 'NQZ24', 'ESZ6', 'NQZ6']
    for sym in symbols:
        try:
            print(f"Subscribing {sym} CME...")
            await client.subscribe_to_market_data(sym, 'CME', DataType.LAST_TRADE | DataType.BBO)
            print(f"Subscribed {sym}!")
        except Exception as e:
            print(f"Failed {sym}: {e}")

    print("Listening for live ticks for 12 seconds...")
    await asyncio.sleep(12)
    await client.disconnect()
    print(f"Done. Total ticks: {tick_count}")

if __name__ == '__main__':
    asyncio.run(main())
