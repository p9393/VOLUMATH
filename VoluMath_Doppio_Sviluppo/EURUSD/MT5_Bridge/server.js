// server.js — VOLUMATH Universal Gateway v12.0 — MT5 Native EURUSD Engine
// Feed: MetaTrader 5 (IC Markets) Python Native Feeder + Live TPO Stream
// Port: HTTP 8888 | WebSocket: ws://127.0.0.1:8888
// Zero VWAP compliance: Pure Dalton TPO, Footprint & Order Flow

const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');
const crypto = require('crypto');
const WebSocket = require('ws');

const HTTP_PORT = Number(process.env.VOLUMATH_PORT || 8888);
const SYMBOL = 'EURUSD';
const TICK_SIZE = 0.00001;
const DECIMALS = 5;
const feederToken = process.env.VOLUMATH_FEEDER_TOKEN || crypto.randomBytes(32).toString('hex');
const allowedFiles = new Set(['index.html', 'style.css', 'engine.js', 'tpo.js', 'vp.js', 'chart.js', 'charts.js', 'main.js', 'volumath.ico', 'command_center_blueprint.jpg']);
function trustedOrigin(req) {
  if (!req.headers.origin) return true;
  try {
    const origin = new URL(req.headers.origin);
    return origin.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(origin.hostname) && origin.port === String(HTTP_PORT);
  } catch (_) { return false; }
}

// ── 1. Telemetria e Stato Feeder ──
const telemetry = {
  activeProvider: 'icmarkets_mt5',
  ticksReceived: 0,
  ticksPerSec: 0,
  lastTickTime: Date.now(),
  connectedClients: 0
};

let tickCountWindow = 0;
setInterval(() => {
  telemetry.ticksPerSec = tickCountWindow;
  tickCountWindow = 0;
  broadcastToBrowserClients({
    type: 'telemetry',
    tps: telemetry.ticksPerSec,
    ticksReceived: telemetry.ticksReceived,
    providerStatus: mt5State.providerStatus,
    freshness: getFreshness()
  });
}, 1000);

const mt5State = {
  feederWs: null,
  providerStatus: 'disconnected',
  activeSymbol: SYMBOL,
  tickSize: TICK_SIZE,
  lastPrice: null,
  lastDepth: null,
  lastTpo: null,
  tpoAvailable: false,
  lastM30Bars: null,
  lastMarketStatus: null,
  lastSignals: null
};
const sourceTimes = { price: 0, depth: 0, tpo: 0, m30: 0, market: 0 };
function getFreshness(now = Date.now()) {
  const result = {};
  for (const [name, timestamp] of Object.entries(sourceTimes)) {
    result[name] = timestamp ? Math.max(0, now - timestamp) : null;
  }
  result.tpoSourceAgeMs = mt5State.lastTpo && Number.isFinite(Number(mt5State.lastTpo.source_time_ms))
    ? Math.max(0, now - Number(mt5State.lastTpo.source_time_ms)) : null;
  const priceTime = mt5State.lastPrice && Number(mt5State.lastPrice.time);
  const utcCandidate = mt5State.lastPrice && Number(mt5State.lastPrice.time_utc_candidate);
  result.priceClockAheadMs = Number.isFinite(priceTime) && priceTime > now + 5000 ? priceTime - now : null;
  result.priceSourceAgeMs = Number.isFinite(utcCandidate) && utcCandidate > 0 && utcCandidate <= now + 5000
    ? Math.max(0, now - utcCandidate) : null;
  result.priceUtcCandidateAheadMs = Number.isFinite(utcCandidate) && utcCandidate > now ? utcCandidate - now : null;
  result.priceUtcCandidateAgeMs = Number.isFinite(utcCandidate) && utcCandidate > 0 && utcCandidate <= now
    ? now - utcCandidate : null;
  return result;
}
function priceSnapshot() {
  return mt5State.lastPrice ? { ...mt5State.lastPrice, type: 'price_snapshot', action: 'price_snapshot' } : null;
}
function operationalCloud(payload, now) {
  const freshness = getFreshness(now);
  const reasons = ['eurusd_analytics_not_validated'];
  if (mt5State.providerStatus !== 'connected') reasons.push('provider_disconnected');
  if (!mt5State.lastMarketStatus || typeof mt5State.lastMarketStatus.market_closed !== 'boolean') reasons.push('market_status_unknown');
  else if (mt5State.lastMarketStatus.market_closed) reasons.push('market_closed');
  if (freshness.priceSourceAgeMs == null || freshness.priceSourceAgeMs > 120000 || freshness.price == null || freshness.price > 120000) reasons.push('price_stale_or_missing');
  if (freshness.tpoSourceAgeMs == null || freshness.tpoSourceAgeMs > 120000 || Number(mt5State.lastTpo && mt5State.lastTpo.source_time_ms) > now + 5000) reasons.push('tpo_stale_or_missing');
  if (!mt5State.tpoAvailable) reasons.push('tpo_source_unavailable');
  const current = mt5State.lastTpo && mt5State.lastTpo.current;
  const positive = x => typeof x === 'number' && Number.isFinite(x) && x > 0;
  if (!current || !positive(current.val) || !positive(current.vah) || current.val > current.vah ||
      !positive(current.tpoc) || !positive(current.vpoc) ||
      typeof current.delta !== 'number' || !Number.isFinite(current.delta) ||
      !Array.isArray(current._source_fields) || !current._source_fields.includes('delta')) {
    reasons.push('tpo_levels_invalid_or_missing');
  }
  const bars = mt5State.lastM30Bars && mt5State.lastM30Bars.bars;
  const bar = Array.isArray(bars) && bars.length ? bars[bars.length - 1] : null;
  if (freshness.m30 == null || freshness.m30 > 30000 || !bar ||
      !positive(bar.time) || !positive(bar.open) || !positive(bar.high) || !positive(bar.low) || !positive(bar.close) ||
      bar.low > bar.high || bar.open < bar.low || bar.open > bar.high || bar.close < bar.low || bar.close > bar.high) {
    reasons.push('m30_stale_or_invalid');
  }
  const quality = { operable: reasons.length === 0, reasons, freshness };
  const result = { ...payload, freshness, providerStatus: mt5State.providerStatus, quality };
  if (!quality.operable && payload.convergence) {
    result.historicalConvergence = payload.convergence;
    result.convergence = { ...payload.convergence, score: 0, direction: 'NEUTRAL', status: 'DATI NON OPERATIVI', in_unison: false, operable: false };
  }
  return result;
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
  if (!trustedOrigin(req)) { res.writeHead(403); return res.end('Forbidden'); }

  // API Endpoints di Controllo Feed MT5
  if (cleanUrl === '/api/feed/connect') {
    if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
    startMt5FeederSubprocess();
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, status: 'connecting', running: true }));
    return;
  }
  if (cleanUrl === '/api/feed/disconnect') {
    if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
    stopMt5FeederSubprocess();
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, status: 'disconnected', running: false }));
    return;
  }
  if (cleanUrl === '/api/feed/status' || cleanUrl === '/api/status') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      running: !!feederProcess,
      enabled: feederEnabled,
      provider: 'icmarkets_mt5',
      symbol: SYMBOL,
      clients: telemetry.connectedClients,
      ticks: telemetry.ticksReceived,
      tps: telemetry.ticksPerSec
    }));
    return;
  }

  let filePath;
  if (cleanUrl.startsWith('/landing')) {
    const sub = cleanUrl.replace(/^\/landing\/?/, '') || 'index.html';
    if (sub.includes('..') || sub.includes('\\')) { res.writeHead(404); return res.end('Not found'); }
    filePath = path.join(__dirname, '..', '..', 'TPO_Landing_Page', sub);
  } else {
    let relativePath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\//, '');
    if (!allowedFiles.has(relativePath)) { res.writeHead(404); return res.end('Not found'); }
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
      const headers = { 'Content-Type': contentType };
      if (extname === '.html' || extname === '.js' || extname === '.css') {
        headers['Cache-Control'] = 'no-store, no-cache, must-revalidate';
      }
      res.writeHead(200, headers);
      res.end(content, 'utf-8');
    }
  });
});

// ── 3. WebSocket Server ──
const wss = new WebSocket.Server({ server, maxPayload: 2 * 1024 * 1024, verifyClient: ({ req }) => trustedOrigin(req) });

function broadcastToBrowserClients(msgObj) {
  const jsonStr = typeof msgObj === 'string' ? msgObj : JSON.stringify(msgObj);
  wss.clients.forEach(client => {
    if (client !== mt5State.feederWs && client.readyState === WebSocket.OPEN) {
      client.send(jsonStr);
    }
  });
}

wss.on('connection', (ws, req) => {
  const ip = req.socket.remoteAddress;

  ws.on('message', (msgRaw) => {
    try {
      const msg = JSON.parse(msgRaw);
      if (!msg || typeof msg !== 'object') return;
      if ((['feed_tick', 'feed_quote_snapshot', 'feed_depth', 'feed_tpo', 'feed_tpo_unavailable', 'feed_m30_bars', 'market_status', 'provider_status'].includes(msg.action) || msg.type === 'provider_status') && ws !== mt5State.feederWs) return;

      if (msg.action === 'feed_signals') {
        const sigMsg = {
          type: 'signals',
          action: 'feed_signals',
          source: msg.source || 'radar_ustec',
          symbol: (typeof SYMBOL !== 'undefined' ? SYMBOL : 'EURUSD'),
          ts: msg.ts || Date.now(),
          count: (Array.isArray(msg.signals) ? msg.signals.length : 0),
          signals: (Array.isArray(msg.signals) ? msg.signals : [])
        };
        mt5State.lastSignals = sigMsg;
        broadcastToBrowserClients(sigMsg);
        console.log('[Gateway] Segnali convergenti inoltrati: ' + sigMsg.count);
        return;
      }

      // A) Registrazione Feeder Python MT5
      if (msg.action === 'register_feeder') {
        if (msg.token !== feederToken || (mt5State.feederWs && mt5State.feederWs !== ws) || !Array.isArray(msg.symbols)) { ws.close(1008, 'Unauthorized'); return; }
        mt5State.feederWs = ws;
        mt5State.providerStatus = 'connecting';
        mt5State.tpoAvailable = false;
        telemetry.activeProvider = 'icmarkets_mt5';
        console.log(`[Gateway] 🟢 Registrato fornitore live MT5 NATIVE: ${msg.system} (${msg.symbols.join(', ')})`);

        broadcastToBrowserClients({
          type: 'provider_status',
          provider: 'icmarkets_mt5',
          status: 'connecting',
          system: 'MetaTrader 5 (EURUSD)',
          symbol: SYMBOL,
          simulated: false,
          info: 'Feeder registrato; verifica connessione broker in corso'
        });
        return;
      }

      // A2) Inoltro cambio stato provider da Feeder Python MT5 (es. Disconnessione broker)
      if (msg.action === 'provider_status' || msg.type === 'provider_status') {
        mt5State.providerStatus = msg.status;
        if (msg.status === 'disconnected') {
          console.warn(`[Gateway] 🔴 Provider segnala stato DISCONNECTED: ${msg.info || ''}`);
        } else {
          console.log(`[Gateway] 🟢 Provider segnala stato: ${msg.status}`);
        }
        broadcastToBrowserClients({
          type: 'provider_status',
          provider: msg.provider || 'icmarkets_mt5',
          status: msg.status,
          system: 'MetaTrader 5 (EURUSD)',
          symbol: SYMBOL,
          simulated: false,
          info: msg.info || ''
        });
        return;
      }

      // A cached terminal quote has its original timestamp and carries no flow.
      if (msg.action === 'feed_quote_snapshot') {
        const price = Number(msg.price), bid = Number(msg.bid), ask = Number(msg.ask), timestamp = Number(msg.time);
        if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(bid) || !Number.isFinite(ask) || !Number.isFinite(timestamp) || timestamp <= 0) return;
        mt5State.lastPrice = { type: 'price_snapshot', action: 'price_snapshot', symbol: SYMBOL, price, bid, ask, time: timestamp, time_utc_candidate: msg.time_utc_candidate, broker_timezone: msg.broker_timezone, source: 'mt5' };
        sourceTimes.price = Date.now();
        __cloudCache.ts = Date.now();
        broadcastToBrowserClients(mt5State.lastPrice);
        return;
      }

      // B) Ricezione Tick Live da Feeder MT5
      if (msg.action === 'feed_tick') {
        const tickTime = Number(msg.time);
        if (!Number.isFinite(Number(msg.price)) || Number(msg.price) <= 0 || !Number.isFinite(Number(msg.bid)) || !Number.isFinite(Number(msg.ask)) || !Number.isFinite(tickTime) || tickTime <= 0) return;
        tickCountWindow++;
        telemetry.ticksReceived++;
        telemetry.lastTickTime = Date.now();

        const tickMsg = {
          type: 'tick',
          action: 'feed_tick',
          symbol: SYMBOL,
          rawSymbol: SYMBOL,
          price: Number(msg.price || msg.last || msg.bid),
          last: Number(msg.last || msg.price || msg.bid),
          bid: Number(msg.bid),
          ask: Number(msg.ask),
          vol: Number(msg.vol || 1),
          side: msg.side || 'buy',
          is_cfd_proxy: !!msg.is_cfd_proxy,
          tickSize: Number(msg.tickSize || TICK_SIZE),
          time: tickTime,
          time_utc_candidate: msg.time_utc_candidate,
          broker_timezone: msg.broker_timezone,
          source: 'mt5',
          dedup_pct: msg.dedup_pct
        };
        if (tickMsg.tickSize > 0) mt5State.tickSize = tickMsg.tickSize;

        mt5State.lastPrice = tickMsg;
        sourceTimes.price = Date.now();
        __cloudCache.ts = Date.now();
        broadcastToBrowserClients(tickMsg);
        return;
      }

      // C) Ricezione Depth Level 2 da Feeder MT5
      if (msg.action === 'feed_depth') {
        const depthMsg = {
          type: 'depth',
          symbol: SYMBOL,
          rawSymbol: SYMBOL,
          bids: msg.bids || [],
          asks: msg.asks || [],
          spread: msg.spread || TICK_SIZE,
          synthetic: !!msg.synthetic
        };

        mt5State.lastDepth = depthMsg;
        sourceTimes.depth = Date.now();
        broadcastToBrowserClients(depthMsg);
        return;
      }

      // D) Ricezione TPO Profilo Dalton da Feeder MT5
      if (msg.action === 'feed_tpo_unavailable') {
        mt5State.tpoAvailable = false;
        __cloudCache.structDirty = true;
        broadcastToBrowserClients({ type: 'tpo_status', status: 'unavailable' });
        return;
      }
      if (msg.action === 'feed_tpo') {
        mt5State.lastTpo = msg;
        mt5State.tpoAvailable = true;
        sourceTimes.tpo = Date.now();
        __cloudCache.ts = Date.now();
        __cloudCache.structDirty = true;
        broadcastToBrowserClients(msg);
        return;
      }

      // D2) Ricezione Barre M30 Reali da Feeder MT5
      if (msg.action === 'feed_m30_bars') {
        mt5State.lastM30Bars = msg;
        sourceTimes.m30 = Date.now();
        __cloudCache.ts = Date.now();
        __cloudCache.structDirty = true;
        broadcastToBrowserClients(msg);
        return;
      }

      // D3) Ricezione Stato Mercato (Chiuso/Weekend) da Feeder MT5
      if (msg.action === 'market_status') {
        mt5State.lastMarketStatus = msg;
        sourceTimes.market = Date.now();
        __cloudCache.ts = Date.now();
        __cloudCache.structDirty = true;
        broadcastToBrowserClients(msg);
        return;
      }

      // E) Comandi dal Browser Client
      if (msg.action === 'select_provider' || msg.action === 'subscribe_symbol') {
        console.log(`[Gateway] Browser client connesso su ${SYMBOL} via MT5.`);

        const isLive = !!(mt5State.feederWs && mt5State.providerStatus === 'connected');
        ws.send(JSON.stringify({
          type: 'provider_status',
          provider: 'icmarkets_mt5',
          status: isLive ? 'connected' : 'disconnected',
          system: 'MetaTrader 5 (EURUSD)',
          symbol: SYMBOL,
          simulated: false,
          info: isLive ? `Feed live MetaTrader 5 attivo su ${SYMBOL}` : 'Feed live MetaTrader 5 disconnesso / in attesa'
        }));

        if (isLive) {
          if (mt5State.lastMarketStatus) ws.send(JSON.stringify(mt5State.lastMarketStatus));
          if (mt5State.lastPrice)        ws.send(JSON.stringify(priceSnapshot()));
          if (mt5State.lastDepth)        ws.send(JSON.stringify(mt5State.lastDepth));
          if (mt5State.lastTpo)          ws.send(JSON.stringify(mt5State.lastTpo));
          if (mt5State.lastM30Bars)      ws.send(JSON.stringify(mt5State.lastM30Bars));
        }
      }

      if (msg.action === 'start_feed') {
        startMt5FeederSubprocess();
      }

      if (msg.action === 'stop_feed') {
        stopMt5FeederSubprocess();
      }

      if (msg.action === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', pingTime: msg.time, serverTime: Date.now() }));
      }

    } catch (e) {
      console.warn('[WebSocket] Errore elaborazione messaggio:', e.message);
    }
  });

  // Client browser: invia benvenuto e stato MT5 immediato
  if (ws !== mt5State.feederWs) {
    telemetry.connectedClients++;
    console.log(`[WebSocket] Client browser connesso da ${ip} (Totali: ${telemetry.connectedClients})`);

    ws.send(JSON.stringify({
      type: 'system',
      status: 'online',
      version: '12.0 MT5-EURUSD-NATIVE',
      provider: 'icmarkets_mt5',
      symbol: SYMBOL,
      ticksReceived: telemetry.ticksReceived,
      ticksPerSec: telemetry.ticksPerSec
    }));

    const isLive = !!(mt5State.feederWs && mt5State.providerStatus === 'connected');
    ws.send(JSON.stringify({
      type: 'provider_status',
      provider: 'icmarkets_mt5',
      status: isLive ? 'connected' : 'disconnected',
      system: 'MetaTrader 5 (EURUSD Live)',
      symbol: SYMBOL,
      simulated: false,
      info: isLive ? 'Connessione MetaTrader 5 EURUSD attiva' : 'MetaTrader 5 disconnesso / in attesa'
    }));

    // Invia SEMPRE lo stato cached noto a qualunque client browser si colleghi o riconnetta,
    // garantendo continuità assoluta anche durante riavvii o lag del feeder Python
    if (mt5State.lastMarketStatus) ws.send(JSON.stringify(mt5State.lastMarketStatus));
    if (mt5State.lastPrice)        ws.send(JSON.stringify(priceSnapshot()));
    if (mt5State.lastDepth)        ws.send(JSON.stringify(mt5State.lastDepth));
    if (mt5State.lastTpo)          ws.send(JSON.stringify(mt5State.lastTpo));
    if (mt5State.lastM30Bars)      ws.send(JSON.stringify(mt5State.lastM30Bars));
    if (mt5State.lastSignals)      ws.send(JSON.stringify(mt5State.lastSignals));
  }

  ws.on('close', () => {
    if (ws === mt5State.feederWs) {
      console.warn('[Gateway] 🔴 Feeder MT5 Python disconnesso!');
      mt5State.feederWs = null;
      mt5State.providerStatus = 'disconnected';
      broadcastToBrowserClients({
        type: 'provider_status',
        provider: 'icmarkets_mt5',
        status: 'disconnected',
        info: 'Feeder MT5 disconnesso...'
      });
    } else {
      telemetry.connectedClients = Math.max(0, telemetry.connectedClients - 1);
      console.log(`[WebSocket] Client browser disconnesso (Rimanenti: ${telemetry.connectedClients})`);
    }
  });

  ws.on('error', () => {});
});

// ── 4. GESTIONE PROCESSO FEEDER MT5 (Auto-Avvio Immediato & Sicuro) ──
let feederProcess = null;
let feederEnabled = true; // ATTIVO DI DEFAULT: si collega istantaneamente all'avvio!

function startMt5FeederSubprocess() {
  if (feederProcess) {
    console.log('[Auto-Bridge] Processo Python MT5 Feeder già attivo.');
    return;
  }
  feederEnabled = true;
  const scriptPath = path.join(__dirname, 'mt5_feeder.py');
  if (!fs.existsSync(scriptPath)) {
    console.warn(`[Auto-Bridge] Script ${scriptPath} non trovato.`);
    return;
  }

  const pythonBin = fs.existsSync('C:\\Python314\\pythonw.exe') 
    ? 'C:\\Python314\\pythonw.exe' 
    : (fs.existsSync('C:\\Python314\\python.exe') ? 'C:\\Python314\\python.exe' : 'python');
  console.log(`[Auto-Bridge] 🚀 Avvio processo Python MT5 Feeder (${pythonBin}) per ${SYMBOL} in background invisibile...`);
  feederProcess = spawn(pythonBin, ['-u', scriptPath], { cwd: __dirname, windowsHide: true, env: { ...process.env, VOLUMATH_FEEDER_TOKEN: feederToken, VOLUMATH_GATEWAY_WS_URL: `ws://127.0.0.1:${HTTP_PORT}` } });
  feederProcess.on('error', (err) => { console.error('[Auto-Bridge] Impossibile avviare Python:', err.message); feederProcess = null; });

  feederProcess.stdout.on('data', (d) => {
    const line = d.toString().trim();
    if (line) console.log(`[MT5 Feeder] ${line}`);
  });

  feederProcess.stderr.on('data', (d) => {
    const line = d.toString().trim();
    if (line) console.warn(`[MT5 Feeder Err] ${line}`);
  });

  feederProcess.on('exit', (code) => {
    console.warn(`[Auto-Bridge] ⚠️ Processo MT5 Feeder terminato (codice: ${code}).`);
    feederProcess = null;
    if (feederEnabled) {
      setTimeout(() => {
        if (feederEnabled) startMt5FeederSubprocess();
      }, 3000);
    }
  });

  broadcastToBrowserClients({
    type: 'provider_status',
    provider: 'icmarkets_mt5',
    status: 'connecting',
    info: 'Avvio feed live MetaTrader 5 EURUSD in corso...'
  });
}

function stopMt5FeederSubprocess() {
  feederEnabled = false;
  if (feederProcess) {
    console.log(`[Auto-Bridge] ⏹ Arresto processo MT5 Feeder (PID: ${feederProcess.pid})...`);
    try {
      const pid = feederProcess.pid;
      feederProcess.kill('SIGTERM');
      // Terminazione mirata ESCLUSIVAMENTE al PID del feeder — NESSUN taskkill generico!
      try { execSync(`taskkill /pid ${pid} /f /t`, { stdio: 'ignore' }); } catch(e) {}
    } catch(e) {}
    feederProcess = null;
  }

  if (mt5State.feederWs) {
    try { mt5State.feederWs.close(); } catch(e) {}
    mt5State.feederWs = null;
  }
  mt5State.providerStatus = 'disconnected';
  console.log(`[Auto-Bridge] ✅ Feed MT5 disconnesso con successo.`);
  broadcastToBrowserClients({
    type: 'provider_status',
    provider: 'icmarkets_mt5',
    status: 'disconnected',
    info: 'Feed MT5 disconnesso (OFFLINE)'
  });
}

// ── 5. START SERVER ──
server.listen(HTTP_PORT, '127.0.0.1', () => {
  console.log('════════════════════════════════════════════════════════════════');
  console.log(`  VOLUMATH GATEWAY v12.0 — METATRADER 5 EURUSD ENGINE ATTIVO `);
  console.log(`  Porta HTTP/WS: ${HTTP_PORT} | Strumento Esclusivo: ${SYMBOL}    `);
  console.log('════════════════════════════════════════════════════════════════');

  // Auto-avvio immediato del Feeder MT5
  if (process.env.VOLUMATH_DISABLE_AUTO_FEED !== '1') startMt5FeederSubprocess();
});

// ================= JARVIS_CLOUD_API (MT5 Fused Engine) =================
const __cloudCache = { ts: 0, builtAtTs: -1, builtAtWall: 0, structDirty: true, cachedPayload: null };

function buildMergedCloudPayload() {
  const tpo = mt5State.lastTpo;
  const px = mt5State.lastPrice;
  const m30 = mt5State.lastM30Bars;
  if (!tpo && !px && !m30) return null;

  const baseCur = (tpo && (tpo.current || (tpo.sessions && tpo.sessions[0]))) || {};
  const cur = { ...baseCur };
  const bars = (m30 && Array.isArray(m30.bars)) ? m30.bars : [];

  if (px && Number(px.price) > 0) {
    cur.price = Number(px.price);
    cur.bid = Number(px.bid || cur.price);
    cur.ask = Number(px.ask || cur.price);
    cur.tick_time = px.time_utc_candidate || null;
    cur.tick_time_broker = px.time || null;
    cur.broker_timezone = px.broker_timezone || null;
  } else if (!cur.price && bars.length > 0) {
    cur.price = Number(bars[bars.length - 1].close || 0);
  }

  if (m30) {
    if (Number(m30.session_high) > 0) cur.high = Number(m30.session_high);
    if (Number(m30.session_low) > 0) cur.low = Number(m30.session_low);
    if (Number(m30.session_open) > 0) cur.session_open = Number(m30.session_open);
    if (Number(m30.prev_close) > 0) cur.prev_close = Number(m30.prev_close);
    if (typeof m30.is_cfd_proxy === 'boolean') cur.is_cfd_proxy = m30.is_cfd_proxy;
  }
  if (mt5State.lastDepth) {
    cur.depth_synthetic = !!mt5State.lastDepth.synthetic;
  }

  const lastBar = bars.length > 0 ? bars[bars.length - 1] : null;
  return {
    type: 'cloud_state',
    symbol: SYMBOL,
    market_closed: !!(mt5State.lastMarketStatus && mt5State.lastMarketStatus.market_closed),
    current: cur,
    sessions: (tpo && Array.isArray(tpo.sessions)) ? tpo.sessions : (cur.vpoc ? [cur] : []),
    live_bars_count: bars.length,
    last_bar: lastBar ? {
      time: lastBar.time,
      bracket_idx: lastBar.bracket_idx,
      bracket_label: lastBar.bracket_label,
      open: lastBar.open,
      high: lastBar.high,
      low: lastBar.low,
      close: lastBar.close,
      vol: lastBar.vol,
      fp_vol: lastBar.fp_vol,
      delta: lastBar.delta,
      buy_vol: lastBar.buy_vol,
      sell_vol: lastBar.sell_vol,
      inst_delta: lastBar.inst_delta,
      raw_delta: lastBar.raw_delta
    } : null,
    _bars: bars
  };
}

function computeServerTopology(payload) {
  if (!payload) return null;
  try {
    const cur = payload.current || (payload.sessions && payload.sessions[0]) || payload;
    const p = Number(cur.price || cur.vpoc || cur.poc || 0);
    if (p <= 0) return null;
    const vah = Number(cur.vah || (p + 150));
    const val = Number(cur.val || (p - 150));
    const vpoc = Number(cur.vpoc || cur.poc || ((vah + val) / 2));
    const high = Number(cur.high || Math.max(p, vah));
    const low = Number(cur.low || Math.min(p, val));
    const range = Math.max(TICK_SIZE, high - low);
    const pocPos = Math.max(0, Math.min(1, (vpoc - low) / range));
    const rawD = Number(cur.delta || 0);

    // Case-sensitive CBOT shape: 'B' (bimodale) !== 'b' (assorbimento bottom)
    const rawShape = String(cur.shape || '').trim();
    const rawShapeAdv = String(cur.shape_adv || '').trim().toUpperCase();
    const isShapeD = rawShape.startsWith('D') || rawShape.startsWith('d');
    const isShapeN = rawShape === 'N' || rawShape.startsWith('N-');
    const isShapeB_Bimodal = rawShape === 'B' || rawShape.startsWith('B-');
    const isShape_b_Asym = rawShape === 'b' || rawShape.startsWith('b-');
    const isShapeP_Asym = rawShape === 'P' || rawShape === 'p' || rawShape.startsWith('P-') || rawShape.startsWith('p-');
    // Ignora "(Adv: P)" fallback placeholder quando la forma base è D/b/N/B
    const shapeAdv = (rawShapeAdv === 'P' && !isShapeP_Asym) ? '' : rawShapeAdv;
    const tails = String(cur.tails || '');
    const extremeTrap = String(cur.extreme_trap || '').toUpperCase();

    const shapeFitD = isShapeD ? 1.0 : (isShapeN ? 0.45 : 0.0);
    const shapeFitB = (isShapeB_Bimodal || shapeAdv === 'Z') ? 1.0 : 0.0;
    const shapeFitP_b = (isShapeP_Asym || isShape_b_Asym || shapeAdv === 'L') ? 1.0 : 0.0;
    const shapeFitM = (shapeAdv === 'M') ? 1.0 : 0.0;
    const shapeFitI = (shapeAdv === 'I') ? 1.0 : 0.0;
    const singlePrintsFit = (tails.includes('SP:') || tails.includes('Single Print') || shapeAdv === 'Z' || shapeAdv === 'M') ? 1.0 : 0.0;

    const tpoc = Number(cur.tpoc || vpoc);
    const dpoc = Number(cur.dpoc || vpoc);
    const pricePos = Math.max(0, Math.min(1, (p - low) / range));
    const inVaBounds = (p >= val && p <= vah);
    const centerPocFit = Math.max(0, 1 - Math.abs(pocPos - 0.5) * 3.2);
    const vaPriceFit = inVaBounds ? 1.0 : Math.max(0, 1 - Math.min(Math.abs(p - vah), Math.abs(p - val)) / (range * 0.25));
    const balanceDeltaFit = Math.max(0, 1 - Math.abs(rawD) / 4000);

    // ── Analisi barre M30 & footprint reali da MT5 (verifica trend vs reale assorbimento) ──
    const bars = Array.isArray(payload._bars) ? payload._bars
      : ((mt5State.lastM30Bars && Array.isArray(mt5State.lastM30Bars.bars)) ? mt5State.lastM30Bars.bars : []);

    let m30TrendFit = 0.0;
    let velCloud = 0.0;
    let isStalledAtExtreme = false;
    let directionalExpansion = false;
    let bearBars = 0, bullBars = 0;
    let lastBarClosePos = 0.5;
    let recentBarDelta = 0;
    let hasRecentBarDelta = false;

    if (bars.length >= 3) {
      const lastBars = bars.slice(-6);
      let upCount = 0, dnCount = 0;
      for (let bi = 1; bi < lastBars.length; bi++) {
        if (lastBars[bi].close > lastBars[bi - 1].close) upCount++;
        if (lastBars[bi].close < lastBars[bi - 1].close) dnCount++;
      }
      if (upCount >= lastBars.length - 2 || dnCount >= lastBars.length - 2) {
        m30TrendFit = 1.0;
      }

      const recent3 = bars.slice(-3);
      recent3.forEach(b => {
        if (b.close < b.open) bearBars++;
        else if (b.close > b.open) bullBars++;
      });
      const lastB = recent3[recent3.length - 1];
      const lastSpan = Math.max(TICK_SIZE, (lastB.high - lastB.low));
      lastBarClosePos = (p - lastB.low) / lastSpan;
      // Somma delta reale dai cluster footprint delle ultime 2 barre M30 se presenti
      bars.slice(-2).forEach(b => {
        if (Array.isArray(b.footprint) && b.footprint.length > 0) {
          hasRecentBarDelta = true;
          b.footprint.forEach(fp => { recentBarDelta += Number(fp.d || 0); });
        }
      });

      const recent = bars.slice(-4);
      const b0 = (recent[0].open + recent[0].close + (recent[0].high + recent[0].low) / 2) / 3;
      const bLast = (recent[recent.length - 1].open + recent[recent.length - 1].close + (recent[recent.length - 1].high + recent[recent.length - 1].low) / 2) / 3;
      const deltaB = Math.abs(bLast - b0);
      // Scala reale: evita che un range >1000pt faccia apparire "ferma" una discesa violenta di 150-300pt
      const velScale = Math.max(35, Math.min(range * 0.30, 160));
      velCloud = Math.min(1.0, deltaB / velScale);
    }

    const cascadeBear = (vpoc > tpoc + 2 && tpoc >= dpoc && p < dpoc && !inVaBounds && p < val && rawD <= -500);
    const cascadeBull = (vpoc < tpoc - 2 && tpoc <= dpoc && p > dpoc && !inVaBounds && p > vah && rawD >= 500);
    const breakoutBearDrive = (val > 0 && p < val && rawD <= -500) && (
      cascadeBear ||
      (bearBars >= 2 && lastBarClosePos < 0.42) ||
      (hasRecentBarDelta && recentBarDelta < -400 && lastBarClosePos < 0.45)
    );
    const breakoutBullDrive = (vah > 0 && p > vah && rawD >= 500) && (
      cascadeBull ||
      (bullBars >= 2 && lastBarClosePos > 0.58) ||
      (hasRecentBarDelta && recentBarDelta > 400 && lastBarClosePos > 0.55)
    );

    const isStrongIntraVaDrive = velCloud > 0.58 && (
      (vpoc > 0 && vah > 0 && p > vpoc && p >= vah - range * 0.12 && rawD > 250) ||
      (vpoc > 0 && val > 0 && p < vpoc && p <= val + range * 0.12 && rawD < -250)
    );
    if (breakoutBearDrive || breakoutBullDrive || (!inVaBounds && velCloud > 0.45) || isStrongIntraVaDrive) {
      directionalExpansion = true;
    } else if ((pricePos > 0.78 || pricePos < 0.22) && velCloud < 0.22) {
      isStalledAtExtreme = true;
    }

    let rawEllipsoid = 15 + (shapeFitD * 45) + (centerPocFit * 30) + (vaPriceFit * 20) + (balanceDeltaFit * 10);

    const trendPosFit = (pricePos > 0.80 || pricePos < 0.20) ? 1.0 : (pricePos > 0.70 || pricePos < 0.30) ? 0.6 : 0.1;
    const strongDeltaFit = Math.min(1.0, Math.abs(rawD) / 2500);
    const netDirectionalAgreement = ((p < val && rawD < -400) || (p > vah && rawD > 400) || (pricePos > 0.65 && rawD > 0) || (pricePos < 0.35 && rawD < 0)) ? 1.0 : 0.25;
    let rawRibbon = 5 + (m30TrendFit * 35) + (trendPosFit * 35) + (strongDeltaFit * 30) + (netDirectionalAgreement * 25) + (shapeFitI * 35);
    if (breakoutBearDrive || breakoutBullDrive) rawRibbon += 95;
    if (cascadeBear || cascadeBull) rawRibbon += 45;

    const wideRangeFit = Math.min(1.0, range / 120);
    let rawHourglass = 5 + (shapeFitB * 50) + (singlePrintsFit * 30) + (wideRangeFit * 15);

    const vol = (cur.total_vol !== undefined && cur.total_vol !== null) ? Number(cur.total_vol) : 50000;
    const lowVolFit = (vol < 35000) ? Math.max(0, (35000 - vol) / 35000) : 0.02;
    const lowDeltaFit = (Math.abs(rawD) < 250) ? 0.65 : 0.05;
    let rawNebula = 2 + (lowVolFit * 125) + (vol < 25000 ? lowDeltaFit * 45 : 0);

    const multiVaFit = (shapeFitM > 0 || (isShapeB_Bimodal && wideRangeFit > 0.55)) ? 1.0 : 0.1;
    let rawTrilobe = 3 + (multiVaFit * 45) + (shapeFitM * 75) + (singlePrintsFit * 20);
    if (shapeFitM > 0) rawHourglass = rawHourglass * 0.55;

    const bothTailsFit = (tails.includes('Top') && tails.includes('Bot') && tails.includes('EXCESS')) ? 1.0 : ((tails.includes('Top') && tails.includes('Bot')) ? 0.5 : 0.1);
    let rawDiamond = 3 + (bothTailsFit * 40) + (centerPocFit * 35);

    const effort = Number(cur.effort || 0);
    const result = Number(cur.result || 0);
    const defensePct = Number(cur.defense_pct || 0);
    const orderFlow = String(cur.order_flow || cur.evr || '').toUpperCase();

    const isTrendExpansionEvr = (effort >= 110 && result >= 115) || orderFlow.includes('CONFIRMED TREND EXPANSION');
    let evrAbsorptionRatio = 1.0;
    if (effort > 0 && result > 0 && !isTrendExpansionEvr) {
      evrAbsorptionRatio = effort / Math.max(1, result);
    }

    // Riconoscimento Asimmetria Estremi con verifica reale sulle barre M30 (anti-falso [BOT/TOP ABSORBED] MQL5)
    const trapValid = extremeTrap && !extremeTrap.includes('NO EXTREME TRAP') && !extremeTrap.includes('[NONE]');
    const trapPriceMatch = trapValid ? extremeTrap.match(/@\s*([\d\.]+)/) : null;
    const trapPrice = trapPriceMatch ? Number(trapPriceMatch[1]) : 0;
    const isTrapNearPrice = (trapPrice > 0) ? (Math.abs(p - trapPrice) <= range * 0.40) : (pricePos < 0.35 || pricePos > 0.65);

    const hasTopTrapKeyword = trapValid && (extremeTrap.includes('TOP') || extremeTrap.includes('UP')) && isTrapNearPrice;
    const hasBotTrapKeyword = trapValid && (extremeTrap.includes('BOT') || extremeTrap.includes('DN')) && isTrapNearPrice;

    const topEvidence = hasTopTrapKeyword || (tails.includes('Top') && tails.includes('EXCESS')) || isShapeP_Asym;
    const botEvidence = hasBotTrapKeyword || (tails.includes('Bot') && tails.includes('EXCESS')) || isShape_b_Asym || shapeAdv === 'L';

    const barTopRejection = !bars.length ? (evrAbsorptionRatio >= 1.35) : (lastBarClosePos <= 0.58 || (hasRecentBarDelta && recentBarDelta < 0) || isStalledAtExtreme);
    const barBotRejection = !bars.length ? (evrAbsorptionRatio >= 1.35) : (lastBarClosePos >= 0.42 || (hasRecentBarDelta && recentBarDelta > 0) || isStalledAtExtreme);

    const isTopTrap = (pricePos >= 0.60) && !breakoutBullDrive && topEvidence && barTopRejection;
    const isBotTrap = (pricePos <= 0.40) && !breakoutBearDrive && botEvidence && barBotRejection;
    const hasExtremeTrap = isTopTrap || isBotTrap;

    const trapAbsorptionFit = hasExtremeTrap ? 1.0 : 0.0;
    let rawFunnel = 5 + (trapAbsorptionFit * 40) + (hasExtremeTrap ? shapeFitP_b * 35 : shapeFitP_b * 10);

    // Equilibrio simmetrico centrale (D-Shape o POC baricentro bilanciato, NON su multi-distribuzioni B/Z/M o low-vol Nebula)
    const isSymmetricEquilibrium = (shapeFitD > 0 || centerPocFit > 0.65)
      && inVaBounds
      && Math.abs(pocPos - 0.5) < 0.22
      && !isStalledAtExtreme
      && !directionalExpansion
      && shapeFitB === 0 && shapeFitM === 0 && shapeFitI === 0
      && vol >= 25000;

    if (vol < 25000) {
      rawEllipsoid = rawEllipsoid * 0.45;
      rawDiamond = rawDiamond * 0.45;
    }

    if (isSymmetricEquilibrium) {
      rawEllipsoid += (centerPocFit * 45) + ((defensePct > 0 ? (defensePct / 100) : 0.75) * 35);
      if (bothTailsFit > 0.5) {
        rawDiamond += 45;
      }
    }

    // Regime d'assorbimento dell'Imbuto: scatta solo su reale assorbimento/rifiuto con trappola coerente
    // (escluso durante Trend Expansion EVR es. Effort 207%/Result 153%, crolli o breakout direzionali)
    const isAbsorptionRegime = (!isSymmetricEquilibrium) && (!isTrendExpansionEvr) && (!breakoutBearDrive && !breakoutBullDrive) && (
      hasExtremeTrap && (isStalledAtExtreme || !inVaBounds || evrAbsorptionRatio >= 1.35 || shapeFitP_b > 0)
    );

    if (isAbsorptionRegime) {
      const evrBonus = Math.min(3.0, evrAbsorptionRatio) * 55;
      const defenseBonus = (defensePct / 100) * 45;
      const stallBonus = isStalledAtExtreme ? 40 : (!inVaBounds ? 20 : 10);
      const passiveBonus = (orderFlow.includes('PASSIVE') || orderFlow.includes('DIVERGENCE')) ? 25 : 0;
      rawFunnel += (evrBonus + defenseBonus + stallBonus + passiveBonus);

      const diamondDamping = Math.max(0.05, 1.0 - Math.max(0, evrAbsorptionRatio - 1.0) * 0.55 - (defensePct > 70 ? 0.45 : 0));
      rawDiamond = rawDiamond * diamondDamping;
      rawEllipsoid = rawEllipsoid * 0.45;
    } else if (directionalExpansion) {
      rawRibbon += Math.max(45, velCloud * 85);
      rawDiamond += (velCloud * 25);
      rawFunnel = rawFunnel * 0.12;
      rawEllipsoid = rawEllipsoid * 0.50;
    } else if (bothTailsFit > 0.5 && Math.abs(pocPos - 0.5) < 0.18 && !isAbsorptionRegime) {
      rawDiamond += 75;
      rawFunnel = rawFunnel * 0.15;
    }

    const sumRaw = rawEllipsoid + rawRibbon + rawHourglass + rawFunnel + rawNebula + rawTrilobe + rawDiamond;
    let pEll = Math.max(1, Math.round((rawEllipsoid / sumRaw) * 100));
    let pRib = Math.max(1, Math.round((rawRibbon / sumRaw) * 100));
    let pHou = Math.max(1, Math.round((rawHourglass / sumRaw) * 100));
    let pFun = Math.max(1, Math.round((rawFunnel / sumRaw) * 100));
    let pTri = Math.max(1, Math.round((rawTrilobe / sumRaw) * 100));
    let pDia = Math.max(1, Math.round((rawDiamond / sumRaw) * 100));
    let pNeb = Math.max(1, Math.round((rawNebula / sumRaw) * 100));

    const pArr = [
      { k: 'ellipsoid', v: pEll }, { k: 'ribbon', v: pRib }, { k: 'hourglass', v: pHou },
      { k: 'funnel', v: pFun }, { k: 'nebula', v: pNeb }, { k: 'trilobe', v: pTri }, { k: 'diamond', v: pDia }
    ];
    const pTotal = pEll + pRib + pHou + pFun + pNeb + pTri + pDia;
    if (pTotal !== 100) {
      pArr.sort((a, b) => b.v - a.v);
      pArr[0].v = Math.max(1, pArr[0].v + (100 - pTotal));
      const pMap = Object.fromEntries(pArr.map(x => [x.k, x.v]));
      pEll = pMap.ellipsoid; pRib = pMap.ribbon; pHou = pMap.hourglass;
      pFun = pMap.funnel; pNeb = pMap.nebula; pTri = pMap.trilobe; pDia = pMap.diamond;
    }

    // Polarità univoca Imbuto e Nastro
    const isBullishFunnel = isBotTrap ? true : (isTopTrap ? false : (pricePos <= 0.48 && !breakoutBearDrive));
    const isBearTrend = breakoutBearDrive || (p < val && rawD < 0) || (rawD < -500 && pricePos < 0.45);
    const ribbonName = isBearTrend ? 'NASTRO ELICOIDALE (VORTEX RIBASSISTA)' : 'NASTRO ELICOIDALE (VORTEX RIALZISTA)';
    const ribbonAction = isBearTrend
      ? (val > 0 && p < val
          ? 'TREND RIDE SHORT — Espansione ribassista sotto Value Area. Trailing dietro DPOC.'
          : 'SLIDE RIBASSISTA INTRA-VA — Pressione venditori verso VAL. Attesa rottura/accettazione.')
      : (vah > 0 && p > vah
          ? 'TREND RIDE LONG — Espansione rialzista sopra Value Area. Trailing dietro DPOC.'
          : 'ROTATION LONG INTRA-VA — Spinta rialzista dentro Value Area. Target POC / VAH prima di espansione.');
    const funnelName = isBullishFunnel ? 'IMBUTO RIALZISTA (Minimi)' : 'IMBUTO RIBASSISTA (Massimi)';
    const funnelAction = isBullishFunnel ? 'SQUEEZE LONG — Assorbimento venditori sui minimi. Target POC / VAH.' : 'SQUEEZE SHORT — Compratori esausti sui massimi. Reiezione verso POC / VAL.';

    const scores = { ellipsoid: pEll, ribbon: pRib, hourglass: pHou, funnel: pFun, nebula: pNeb, trilobe: pTri, diamond: pDia };
    const items = [
      { key: 'ellipsoid', score: pEll, name: 'ELLISSOIDE GRAVITAZIONALE', sym: '🪐', action: 'MEAN REVERSION — Compra VAL, Vendi VAH. Target POC.' },
      { key: 'ribbon', score: pRib, name: ribbonName, sym: '🌪️', action: ribbonAction },
      { key: 'hourglass', score: pHou, name: 'CLESSIDRA A DOPPIO LOBO', sym: '⏳', action: 'BIMODAL VACUUM — Gioca i rimbalzi nei lobi o il breakout rapido nel collo.' },
      { key: 'funnel', score: pFun, name: funnelName, sym: '🧲', action: funnelAction },
      { key: 'nebula', score: pNeb, name: 'NEBULOSA DISPERSA', sym: '☁️', action: 'FLAT ASSOLUTO — Mercato privo di memoria e trazione istituzionale. Hands-Off.' },
      { key: 'trilobe', score: pTri, name: 'TRILOBO MULTI-DISTRIBUZIONE', sym: '🔱', action: 'MULTI-VA SCALPING — Opera all\'interno dei 3 lobi, rifiuto dei 2 vuoti intermedi.' },
      { key: 'diamond', score: pDia, name: 'DIAMANTE NEUTRAL-EXTREME', sym: '💠', action: 'DIAMOND BREAKOUT — Attendi la compressione verso il POC e la rottura dei vertici.' }
    ];
    items.sort((a, b) => b.score - a.score);
    const best = items[0];
    return {
      active: best.key,
      name: best.name,
      sym: best.sym,
      action: best.action,
      confidence: best.score,
      funnel_direction: isBullishFunnel ? 'LONG' : 'SHORT',
      trend_direction: isBearTrend ? 'SHORT' : 'LONG',
      scores: scores
    };
  } catch (err) {
    return null;
  }
}

function computeServerConvergence(payload, topo) {
  if (!payload) return { score: 0, direction: 'NEUTRAL', status: 'STANDBY', in_unison: false, bull_count: 0, bear_count: 0 };
  try {
    const cur = payload.current || (payload.sessions && payload.sessions[0]) || payload;
    const p = Number(cur.price || cur.vpoc || cur.poc || 0);
    const vah = Number(cur.vah || 0);
    const val = Number(cur.val || 0);
    const vpoc = Number(cur.vpoc || cur.poc || 0);
    const netDelta = Number(cur.delta ?? cur.instDelta ?? 0);
    const rawLines = Array.isArray(cur.raw_lines) ? cur.raw_lines : [];

    // Factor 1: Order Flow & Net Delta
    let ofScore = 0;
    if (netDelta <= -600) ofScore = -1;
    else if (netDelta >= 600) ofScore = 1;

    // Factor 2: Dalton TPO Structure
    let daltonScore = 0;
    if (val > 0 && p < val - TICK_SIZE) daltonScore = -1;
    else if (vah > 0 && p > vah + TICK_SIZE) daltonScore = 1;
    else if (val > 0 && vah > 0 && vpoc > 0) {
      if (p > vpoc + 4.0) daltonScore = 1;
      else if (p < vpoc - 4.0) daltonScore = -1;
    }

    // Factor 3: MT5 Live Bracket & EVR (priorita' a live_bracket rispetto a rawLines)
    let mt5Score = 0;
    const bracketStr = String(cur.live_bracket || '').toUpperCase();
    const hasSellersPush = bracketStr
      ? bracketStr.includes('SELLERS IN PUSH')
      : rawLines.some(l => typeof l === 'string' && l.toUpperCase().includes('SELLERS IN PUSH'));
    const hasBuyersPush = bracketStr
      ? bracketStr.includes('BUYERS IN PUSH')
      : rawLines.some(l => typeof l === 'string' && l.toUpperCase().includes('BUYERS IN PUSH'));
    if (hasSellersPush) mt5Score = -1;
    else if (hasBuyersPush) mt5Score = 1;
    else {
      const evrStr = String(cur.order_flow || cur.evr || cur.evr_metrics || '').toUpperCase();
      if (evrStr.includes('BEAR') || evrStr.includes('DISTRIBUZIONE') || evrStr.includes('DISTRIBUTION') || evrStr.includes('SELL')) mt5Score = -1;
      else if (evrStr.includes('BULL') || evrStr.includes('ACCUMULO') || evrStr.includes('ACCUMULATION') || evrStr.includes('BUY')) mt5Score = 1;
      else {
        const effV = Number(cur.effort || 0);
        const resV = Number(cur.result || 0);
        if (effV > 0 && resV > 0 && (effV / Math.max(1, resV)) >= 1.25 && netDelta !== 0) {
          mt5Score = netDelta < 0 ? 1 : -1; // Assorbimento: lato passivo opposto al Delta aggressivo
        }
      }
    }

    // Factor 4: Golden VPOC Offset
    let pocScore = 0;
    if (vpoc > 0 && p > 0) {
      const diff = p - vpoc;
      if (diff <= -4.0) pocScore = -1;
      else if (diff >= 4.0) pocScore = 1;
    }

    let bullCount = 0;
    let bearCount = 0;
    if (ofScore > 0) bullCount++; else if (ofScore < 0) bearCount++;
    if (daltonScore > 0) bullCount++; else if (daltonScore < 0) bearCount++;
    if (mt5Score > 0) bullCount++; else if (mt5Score < 0) bearCount++;
    if (pocScore > 0) bullCount++; else if (pocScore < 0) bearCount++;

    let status = 'NEUTRALE BILANCIATO';
    let direction = 'NEUTRAL';
    let inUnison = false;
    let score = 0;

    if (bearCount >= 3) {
      status = `CONVERGENZA SELL (${bearCount}/4)`;
      direction = 'SHORT';
      inUnison = true;
      score = bearCount;
    } else if (bullCount >= 3) {
      status = `CONVERGENZA BUY (${bullCount}/4)`;
      direction = 'LONG';
      inUnison = true;
      score = bullCount;
    } else if (bearCount === 2 && bullCount === 2) {
      status = 'SEGNALI CONTRASTANTI (2 BUY / 2 SELL)';
    } else if (bearCount === 2) {
      status = 'PARZIALE SELL (2/4)';
      direction = 'PARTIAL_SHORT';
      inUnison = false;
      score = 2;
    } else if (bullCount === 2) {
      status = 'PARZIALE BUY (2/4)';
      direction = 'PARTIAL_LONG';
      inUnison = false;
      score = 2;
    }

    return {
      score,
      direction,
      status,
      in_unison: inUnison,
      bull_count: bullCount,
      bear_count: bearCount,
      factors: {
        order_flow: ofScore,
        dalton_structure: daltonScore,
        mt5_bracket: mt5Score,
        poc_offset: pocScore
      }
    };
  } catch (e) {
    return { score: 0, direction: 'NEUTRAL', status: 'ERROR', in_unison: false, bull_count: 0, bear_count: 0 };
  }
}

server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

try {
  const __prev = server.listeners('request').slice();
  server.removeAllListeners('request');
  server.on('request', function (req, res) {
    if (!trustedOrigin(req)) { res.writeHead(403); return res.end('Forbidden'); }
    let p = '/';
    try { p = new URL(req.url, 'http://127.0.0.1').pathname; } catch (e) { p = String(req.url || '/'); }
    if (p === '/api/cloud' || p === '/api/state' || p === '/api/ustec') {
      const nowWall = Date.now();
      if (__cloudCache.cachedPayload && !__cloudCache.structDirty &&
          (__cloudCache.builtAtTs === __cloudCache.ts || (nowWall - __cloudCache.builtAtWall) < 150)) {
        const fastObj = Object.assign({}, __cloudCache.cachedPayload, {
          ageMs: __cloudCache.ts ? (nowWall - __cloudCache.ts) : null,
          freshness: getFreshness(nowWall), providerStatus: mt5State.providerStatus
        });
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
        return res.end(JSON.stringify(operationalCloud(fastObj, nowWall)));
      }
      const merged = buildMergedCloudPayload();
      const topo = computeServerTopology(merged);
      const conv = computeServerConvergence(merged, topo);
      const publicData = merged ? {
        type: merged.type,
        symbol: merged.symbol,
        market_closed: merged.market_closed,
        current: merged.current,
        sessions: merged.sessions,
        live_bars_count: merged.live_bars_count,
        last_bar: merged.last_bar
      } : null;
      const respObj = {
        ok: Boolean(publicData),
        symbol: (typeof SYMBOL !== 'undefined' ? SYMBOL : 'EURUSD'),
        market_closed: !!(publicData && publicData.market_closed),
        ageMs: __cloudCache.ts ? (nowWall - __cloudCache.ts) : null,
        freshness: getFreshness(nowWall), providerStatus: mt5State.providerStatus,
        topology: topo,
        convergence: conv,
        data: publicData
      };
      __cloudCache.builtAtTs = __cloudCache.ts;
      __cloudCache.builtAtWall = nowWall;
      __cloudCache.structDirty = false;
      __cloudCache.cachedPayload = respObj;
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
      return res.end(JSON.stringify(operationalCloud(respObj, nowWall)));
    }
    if (p === '/api/signals' && req.method === 'POST') {
      let _raw = '';
      req.on('data', function (c) { _raw += c; if (_raw.length > 2000000) { req.destroy(); } });
      req.on('end', function () {
        try {
          const body = JSON.parse(_raw || '{}');
          const sigMsg = {
            type: 'signals',
            action: 'feed_signals',
            source: body.source || 'jarvis_radar_ustec',
            symbol: (typeof SYMBOL !== 'undefined' ? SYMBOL : 'EURUSD'),
            ts: body.ts || Date.now(),
            count: (Array.isArray(body.signals) ? body.signals.length : 0),
            signals: (Array.isArray(body.signals) ? body.signals : [])
          };
          mt5State.lastSignals = sigMsg;
          broadcastToBrowserClients(sigMsg);
          res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          return res.end(JSON.stringify({ ok: true, broadcast: sigMsg.count, ts: sigMsg.ts }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          return res.end(JSON.stringify({ ok: false, error: String((e && e.message) || e) }));
        }
      });
      return;
    }
    if (p === '/api/signals' && req.method === 'GET') {
      const _last = (mt5State.lastSignals ? mt5State.lastSignals : { type: 'signals', count: 0, signals: [] });
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
      return res.end(JSON.stringify({ ok: true, last: _last }));
    }
    if (p === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      return res.end(JSON.stringify({
        ok: true,
        uptime: process.uptime(),
        cached: !!(mt5State.lastTpo || mt5State.lastPrice || mt5State.lastM30Bars),
        hasPrice: !!mt5State.lastPrice,
        hasTpo: !!mt5State.lastTpo,
        hasM30: !!mt5State.lastM30Bars,
        providerStatus: mt5State.providerStatus,
        freshness: getFreshness(),
        ageMs: __cloudCache.ts ? (Date.now() - __cloudCache.ts) : null
      }));
    }
    if (__prev.length) { try { return __prev[0](req, res); } catch (e) {} }
    res.writeHead(404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: false, error: 'not found', path: p }));
  });
  console.log('[JARVIS_CLOUD_API] endpoint /api/cloud (fused MT5) attivo');
} catch (e) { console.log('[JARVIS_CLOUD_API] errore api:', e.message); }
// ================= END JARVIS_CLOUD_API =================

