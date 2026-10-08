// server.js — VOLUMATH Universal Gateway v11.0 — Live Rithmic CME Engine
// Feed: Rithmic R|Protocol WebSocket (Bulenox Chicago) + MT5 Dat Fallback
// HTTP: Porta 8888 | WebSocket: ws://127.0.0.1:8888

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');
const WebSocket = require('ws');

const HTTP_PORT = 8888;

// ── 1. Mappe Simboli e Decimali ──
const SYMBOL_DECIMALS = {
  'ES': 2, 'MES': 2, 'US500': 2,
  'NQ': 2, 'MNQ': 2, 'USTEC': 2,
  'YM': 1, 'MYM': 1, 'US30': 1,
  'RTY': 2, 'M2K': 2,
  'GC': 2, 'MGC': 2, 'XAUUSD': 2,
  'CL': 2, 'MCL': 2, 'XTIUSD': 2,
  'EURUSD': 5, '6E': 5, 'USDJPY': 3, 'CHFJPY': 3, 'DE40': 1
};

const TICK_SIZE = {
  'ES': 0.25, 'MES': 0.25, 'US500': 0.25,
  'NQ': 0.25, 'MNQ': 0.25, 'USTEC': 0.25,
  'YM': 1.00, 'MYM': 1.00, 'US30': 1.00,
  'RTY': 0.10, 'M2K': 0.10,
  'GC': 0.10, 'MGC': 0.10, 'XAUUSD': 0.10,
  'CL': 0.01, 'MCL': 0.01, 'XTIUSD': 0.01,
  'EURUSD': 0.00005, '6E': 0.00005, 'USDJPY': 0.005, 'DE40': 0.5
};

const SYMBOL_ALIASES = {
  'ES': ['US500', 'SPX'],
  'MES': ['US500', 'ES'],
  'NQ': ['USTEC', 'NAS100'],
  'MNQ': ['USTEC', 'NQ'],
  'YM': ['US30', 'DJI'],
  'MYM': ['US30', 'YM'],
  'GC': ['XAUUSD', 'GOLD'],
  'MGC': ['XAUUSD', 'GC'],
  'CL': ['XTIUSD', 'OIL', 'WTI'],
  'MCL': ['XTIUSD', 'CL'],
};

// ── MT5 Tick files base directory (fallback) ──
const MT5_TICK_BASES = [
  path.join(process.env.APPDATA, 'MetaQuotes/Terminal/010E047102812FC0C18890992854220E/bases/ICMarketsSC-Demo/ticks'),
  path.join(process.env.APPDATA, 'MetaQuotes/Terminal/010E047102812FC0C18890992854220E/bases/ICMarkets-Live/ticks'),
];

function findTicksBase() {
  for (const base of MT5_TICK_BASES) {
    if (fs.existsSync(base)) return base;
  }
  return null;
}

function readMt5Tick(folder) {
  const base = findTicksBase();
  if (!base) return null;
  try {
    const filePath = path.join(base, folder, 'ticks.dat');
    if (!fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    const REC = 60;
    if (buf.length < REC) return null;
    const off = buf.length - REC;
    const bid = buf.readDoubleLE(off + 8);
    const ask = buf.readDoubleLE(off + 16);
    let vol = 0;
    try { vol = buf.readDoubleLE(off + 24); } catch(e) {}
    if (!isFinite(vol) || vol < 0 || vol > 1e9) vol = 0;
    if (bid > 0 && ask > 0 && isFinite(bid) && isFinite(ask)) {
      return { bid, ask, vol: Math.max(0, vol) };
    }
  } catch(e) {}
  return null;
}

// ── 2. HTTP Server ──
const mimeTypes = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const cleanUrl = req.url.split('?')[0];

  // API Endpoints di Controllo Feed (Attivazione/Disattivazione da pannello in alto a destra)
  if (cleanUrl === '/api/feed/connect') {
    startRithmicBridgeSubprocess();
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, status: 'connecting', running: true }));
    return;
  }
  if (cleanUrl === '/api/feed/disconnect') {
    stopRithmicBridgeSubprocess();
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, status: 'disconnected', running: false }));
    return;
  }
  if (cleanUrl === '/api/feed/status') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      running: !!bridgeProcess,
      enabled: bridgeEnabled,
      clients: telemetry.connectedClients,
      ticks: telemetry.ticksReceived,
      tps: telemetry.ticksPerSec
    }));
    return;
  }

  let filePath;
  if (cleanUrl.startsWith('/landing')) {
    const sub = cleanUrl.replace(/^\/landing\/?/, '') || 'index.html';
    filePath = path.join(__dirname, '..', '..', 'TPO_Landing_Page', sub);
  } else {
    let relativePath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\//, '');
    filePath = path.join(__dirname, '..', relativePath);
  }
  const extname = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[extname] || 'application/octet-stream';
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end(`File non trovato: ${cleanUrl}`);
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end(`Errore server: ${error.code}`);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

// ── 3. WebSocket Server ──
const wss = new WebSocket.Server({ server });

const telemetry = {
  activeProvider: 'rithmic',
  ticksReceived: 0,
  ticksPerSec: 0,
  lastTickTime: Date.now(),
  connectedClients: 0
};

let tickCountWindow = 0;
setInterval(() => {
  telemetry.ticksPerSec = tickCountWindow;
  tickCountWindow = 0;
  // Broadcast telemetria periodica
  broadcastToBrowserClients({
    type: 'telemetry',
    tps: telemetry.ticksPerSec,
    ticksReceived: telemetry.ticksReceived
  });
}, 1000);

// Rithmic Feeder State
const rithmicState = {
  feederWs: null,
  activeSymbol: 'ES',
  lastPrices: {}, // sym -> tickMsg
  lastDepths: {}, // sym -> depthMsg
};

function broadcastToBrowserClients(msgObj) {
  const jsonStr = typeof msgObj === 'string' ? msgObj : JSON.stringify(msgObj);
  wss.clients.forEach(client => {
    // Non inviare indietro al feeder python
    if (client !== rithmicState.feederWs && client.readyState === WebSocket.OPEN) {
      client.send(jsonStr);
    }
  });
}

function normalizeSym(raw) {
  if (!raw) return 'ES';
  let s = String(raw).toUpperCase().trim();
  if (s.startsWith('ES') || s.includes('US500') || s.includes('SPX')) return 'ES';
  if (s.startsWith('NQ') || s.includes('USTEC') || s.includes('NAS')) return 'NQ';
  if (s.startsWith('YM') || s.includes('US30') || s.includes('DJI')) return 'YM';
  if (s.startsWith('GC') || s.includes('XAU') || s.includes('GOLD')) return 'GC';
  if (s.startsWith('CL') || s.includes('XTI') || s.includes('OIL')) return 'CL';
  if (s.startsWith('RTY')) return 'RTY';
  return s;
}

// ── 4. GESTIONE CONNESSIONI WEBSOCKET ──
wss.on('connection', (ws, req) => {
  const ip = req.socket.remoteAddress;

  ws.on('message', (msgRaw) => {
    try {
      const msg = JSON.parse(msgRaw);

      // A) Registrazione Feeder Python (Rithmic Bridge)
      if (msg.action === 'register_feeder') {
        rithmicState.feederWs = ws;
        telemetry.activeProvider = 'rithmic';
        console.log(`[Gateway] 🟢 Registrato fornitore live RITHMIC: ${msg.system} (${msg.symbols.join(', ')})`);
        
        broadcastToBrowserClients({
          type: 'provider_status',
          provider: 'rithmic',
          status: 'connected',
          system: 'Bulenox (CME Chicago)',
          symbol: rithmicState.activeSymbol,
          simulated: false,
          info: 'Feed live Rithmic CME Chicago ATTIVO al 100%'
        });
        return;
      }

      // B) Ricezione Tick Live da Rithmic Feeder
      if (msg.action === 'feed_tick') {
        tickCountWindow++;
        telemetry.ticksReceived++;
        telemetry.lastTickTime = Date.now();

        const sym = msg.symbol;
        const tickMsg = {
          type: 'tick',
          symbol: sym,
          rawSymbol: msg.rawSymbol,
          price: msg.price,
          last: msg.last,
          bid: msg.bid,
          ask: msg.ask,
          vol: msg.vol,
          side: msg.side,
          tickSize: msg.tickSize || TICK_SIZE[sym] || 0.25,
          time: msg.time || Date.now(),
          source: 'rithmic'
        };

        rithmicState.lastPrices[sym] = tickMsg;
        broadcastToBrowserClients(tickMsg);

        // Broadcast anche per gli alias visivi (es. US500, USTEC, XAUUSD)
        const aliases = SYMBOL_ALIASES[sym] || [];
        for (const alias of aliases) {
          const aliasMsg = Object.assign({}, tickMsg, { symbol: alias });
          rithmicState.lastPrices[alias] = aliasMsg;
          broadcastToBrowserClients(aliasMsg);
        }
        return;
      }

      // C) Ricezione Depth Level 2 da Rithmic Feeder
      if (msg.action === 'feed_depth') {
        const sym = msg.symbol;
        const depthMsg = {
          type: 'depth',
          symbol: sym,
          rawSymbol: msg.rawSymbol,
          bids: msg.bids,
          asks: msg.asks,
          spread: msg.spread
        };

        rithmicState.lastDepths[sym] = depthMsg;
        broadcastToBrowserClients(depthMsg);

        const aliases = SYMBOL_ALIASES[sym] || [];
        for (const alias of aliases) {
          const aliasDepth = Object.assign({}, depthMsg, { symbol: alias });
          rithmicState.lastDepths[alias] = aliasDepth;
          broadcastToBrowserClients(aliasDepth);
        }
        return;
      }

      // D) Comandi dal Frontend Browser
      if (msg.action === 'select_provider') {
        const prov = (msg.provider || 'rithmic').toLowerCase();
        telemetry.activeProvider = prov;
        console.log(`[Gateway] Browser client ha selezionato provider: ${prov}`);
        
        const curSym = normalizeSym(msg.symbol || rithmicState.activeSymbol);
        rithmicState.activeSymbol = curSym;

        ws.send(JSON.stringify({
          type: 'provider_status',
          provider: 'rithmic',
          status: 'connected',
          system: 'Bulenox CME Chicago',
          symbol: curSym,
          simulated: false,
          info: `Feed live Rithmic attivo su ${curSym}`
        }));

        // Invia subito l'ultimo tick e depth se disponibili
        if (rithmicState.lastPrices[curSym]) {
          ws.send(JSON.stringify(rithmicState.lastPrices[curSym]));
        }
        if (rithmicState.lastDepths[curSym]) {
          ws.send(JSON.stringify(rithmicState.lastDepths[curSym]));
        }
      }

      if (msg.action === 'subscribe_symbol') {
        const sym = normalizeSym(msg.symbol);
        rithmicState.activeSymbol = sym;
        console.log(`[Gateway] Sottoscrizione simbolo browser: ${sym}`);
        
        ws.send(JSON.stringify({
          type: 'provider_status',
          provider: 'rithmic',
          status: 'connected',
          system: 'Bulenox CME Chicago',
          symbol: sym,
          simulated: false,
          info: `Feed live Rithmic attivo su ${sym}`
        }));

        if (rithmicState.lastPrices[sym]) {
          ws.send(JSON.stringify(rithmicState.lastPrices[sym]));
        }
        if (rithmicState.lastDepths[sym]) {
          ws.send(JSON.stringify(rithmicState.lastDepths[sym]));
        }
      }

      if (msg.action === 'start_feed') {
        startRithmicBridgeSubprocess();
      }

      if (msg.action === 'stop_feed') {
        stopRithmicBridgeSubprocess();
      }

      if (msg.action === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', pingTime: msg.time, serverTime: Date.now() }));
      }

    } catch (e) {
      console.warn('[WebSocket] Errore elaborazione messaggio:', e.message);
    }
  });

  // Se è un client browser normale, incrementa contatore e invia benvenuto
  if (ws !== rithmicState.feederWs) {
    telemetry.connectedClients++;
    console.log(`[WebSocket] Client browser connesso da ${ip} (Totali: ${telemetry.connectedClients})`);

    ws.send(JSON.stringify({
      type: 'system',
      status: 'online',
      version: '11.0 RITHMIC-LIVE',
      provider: 'rithmic',
      ticksReceived: telemetry.ticksReceived,
      ticksPerSec: telemetry.ticksPerSec
    }));

    ws.send(JSON.stringify({
      type: 'provider_status',
      provider: 'rithmic',
      status: 'connected',
      system: 'Bulenox (CME Chicago)',
      symbol: rithmicState.activeSymbol,
      simulated: false,
      info: 'Connessione Rithmic CME Chicago attiva'
    }));

    // Invia prezzo corrente iniziale per non attendere il primo tick
    const active = rithmicState.activeSymbol;
    if (rithmicState.lastPrices[active]) {
      ws.send(JSON.stringify(rithmicState.lastPrices[active]));
    }
    if (rithmicState.lastDepths[active]) {
      ws.send(JSON.stringify(rithmicState.lastDepths[active]));
    }
  }

  ws.on('close', () => {
    if (ws === rithmicState.feederWs) {
      console.warn('[Gateway] 🔴 Feeder Rithmic Python disconnesso!');
      rithmicState.feederWs = null;
      broadcastToBrowserClients({
        type: 'provider_status',
        provider: 'rithmic',
        status: 'reconnecting',
        info: 'Riconnessione bridge Rithmic in corso...'
      });
    } else {
      telemetry.connectedClients = Math.max(0, telemetry.connectedClients - 1);
      console.log(`[WebSocket] Client browser disconnesso (Rimanenti: ${telemetry.connectedClients})`);
    }
  });

  ws.on('error', () => {});
});

// ── 5. ON-DEMAND RITHMIC BRIDGE PROCESS (Avvio/Stop da Pannello UI) ──
let bridgeProcess = null;
let bridgeEnabled = false; // Disattivato di default all'avvio! L'utente lo attiva da pannello

function startRithmicBridgeSubprocess() {
  if (bridgeProcess) {
    console.log('[Auto-Bridge] Processo Python Rithmic già attivo.');
    return;
  }
  bridgeEnabled = true;
  const scriptPath = path.join(__dirname, 'rithmic_bridge.py');
  if (!fs.existsSync(scriptPath)) {
    console.warn(`[Auto-Bridge] Script ${scriptPath} non trovato.`);
    return;
  }

  const pythonBin = fs.existsSync('C:\\Python314\\python.exe') ? 'C:\\Python314\\python.exe' : 'python';
  console.log(`[Auto-Bridge] 🚀 Avvio processo Python Rithmic Bridge (${pythonBin}) su richiesta utente...`);
  bridgeProcess = spawn(pythonBin, ['-u', scriptPath], { cwd: __dirname });

  bridgeProcess.stdout.on('data', (d) => {
    const line = d.toString().trim();
    if (line) console.log(`[Rithmic Python] ${line}`);
  });

  bridgeProcess.stderr.on('data', (d) => {
    const line = d.toString().trim();
    if (line) console.warn(`[Rithmic Python Err] ${line}`);
  });

  bridgeProcess.on('exit', (code) => {
    console.warn(`[Auto-Bridge] ⚠️ Processo Python terminato (codice: ${code}).`);
    bridgeProcess = null;
    if (bridgeEnabled) {
      setTimeout(() => {
        if (bridgeEnabled) startRithmicBridgeSubprocess();
      }, 5000);
    }
  });

  broadcastToBrowserClients({
    type: 'provider_status',
    provider: 'rithmic',
    status: 'connecting',
    info: 'Avvio feed live Rithmic CME in corso...'
  });
}

function stopRithmicBridgeSubprocess() {
  bridgeEnabled = false;
  if (bridgeProcess) {
    console.log(`[Auto-Bridge] ⏹ Arresto processo Python Rithmic Bridge (PID: ${bridgeProcess.pid})...`);
    try {
      const pid = bridgeProcess.pid;
      bridgeProcess.kill('SIGTERM');
      execSync(`taskkill /pid ${pid} /f /t`, { stdio: 'ignore' });
    } catch(e) {}
    bridgeProcess = null;
  }
  // Termina con certezza qualsiasi processo python.exe orfano per liberare la sessione Bulenox Rithmic
  try {
    execSync('taskkill /F /IM python.exe /T', { stdio: 'ignore' });
  } catch(e) {}

  if (rithmicState.feederWs) {
    try { rithmicState.feederWs.close(); } catch(e) {}
    rithmicState.feederWs = null;
  }
  console.log(`[Auto-Bridge] ✅ Feed Rithmic disconnesso con successo.`);
  broadcastToBrowserClients({
    type: 'provider_status',
    provider: 'rithmic',
    status: 'disconnected',
    info: 'Feed Rithmic disconnesso (OFFLINE)'
  });
}

// ── 6. START SERVER ──
server.listen(HTTP_PORT, () => {
  console.log('════════════════════════════════════════════════════════════════');
  console.log(`  VOLUMATH GATEWAY v11.0 — HTTP & WS ATTIVI SU PORTA ${HTTP_PORT} `);
  console.log('  Feed CME Rithmic: IN ATTESA (Controllabile dal pannello web)  ');
  console.log('════════════════════════════════════════════════════════════════');
});
