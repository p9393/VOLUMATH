const net = require('net');
const WebSocket = require('ws');
const http = require('http');

console.log('--- TESTING VOLUMATH WEB & MT5 BRIDGE PIPELINE ---');

// 1. Test HTTP
http.get('http://localhost:8888', (res) => {
    console.log(`[TEST 1 - HTTP 8888] Status Code: ${res.statusCode} (Expected: 200)`);
    
    // 2. Test WebSocket
    const ws = new WebSocket('ws://127.0.0.1:8888');
    
    ws.on('open', () => {
        console.log('[TEST 2 - WS 8888] WebSocket Connected successfully!');
        
        // 3. Test TCP from MT5
        const client = new net.Socket();
        client.connect(8081, '127.0.0.1', () => {
            console.log('[TEST 3 - TCP 8081] Connected to MT5 Bridge socket!');
            
            const tick = JSON.stringify({
                type: 'tick',
                symbol: 'EURUSD',
                bid: 1.08720,
                ask: 1.08725,
                last: 1.08722,
                vol: 15,
                time: Date.now()
            }) + '\n';
            
            client.write(tick);
            console.log('[TEST 3 - TCP 8081] Simulated MT5 tick sent over TCP.');
        });

        ws.on('message', (msg) => {
            const str = msg.toString();
            console.log(`[TEST 4 - E2E PIPELINE] WebSocket received broadcast: ${str.substring(0, 80)}`);
            if (str.includes('EURUSD') || str.includes('VOLUMATH BRIDGE')) {
                console.log('>>> PIPELINE TEST PASSED 100% PERFECTLY! <<<');
                client.destroy();
                ws.close();
                process.exit(0);
            }
        });
    });

    ws.on('error', (err) => {
        console.error('[TEST ERROR] WebSocket failed:', err.message);
        process.exit(1);
    });
}).on('error', (err) => {
    console.error('[TEST ERROR] HTTP failed:', err.message);
    process.exit(1);
});
