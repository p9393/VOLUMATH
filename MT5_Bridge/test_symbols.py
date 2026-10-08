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

    counts = {}
    def handle_tick(data):
        sym = data.get("symbol")
        counts[sym] = counts.get(sym, 0) + 1

    client.on_tick += handle_tick

    await client.connect(plants=[SysInfraType.TICKER_PLANT])
    print("Connected to Rithmic Ticker Plant!")

    test_syms = [
        ('ESZ6', 'CME'), ('MESZ6', 'CME'),
        ('NQZ6', 'CME'), ('MNQZ6', 'CME'),
        ('YMZ6', 'CBOT'), ('MYMZ6', 'CBOT'),
        ('RTYZ6', 'CME'), ('M2KZ6', 'CME'),
        ('GCZ6', 'COMEX'), ('MGCZ6', 'COMEX'),
        ('CLZ6', 'NYMEX'), ('MCLZ6', 'NYMEX'),
    ]

    for sym, exch in test_syms:
        try:
            await client.subscribe_to_market_data(sym, exch, DataType.LAST_TRADE | DataType.BBO)
        except Exception as e:
            print(f"Error {sym} {exch}: {e}")

    print("Listening for 6 seconds...")
    await asyncio.sleep(6)
    await client.disconnect()
    print("Active symbols and tick counts received:")
    for sym, count in counts.items():
        print(f"  {sym}: {count} ticks")

if __name__ == '__main__':
    asyncio.run(main())
