// Isolated smoke test: no MT5 terminal or production gateway is required.
const { spawn } = require('child_process');
const http = require('http');
const WebSocket = require('ws');
const assert = require('assert');
const port = 18888;
const child = spawn(process.execPath, ['server.js'], { cwd: __dirname, env: { ...process.env, VOLUMATH_PORT: String(port), VOLUMATH_DISABLE_AUTO_FEED: '1', VOLUMATH_FEEDER_TOKEN: 'isolated-test-token' }, stdio: 'ignore' });
function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, ...options }, res => {
      let body = ''; res.on('data', c => body += c); res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject); req.end();
  });
}
function nextMessage(ws, predicate) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { ws.off('message', handler); reject(new Error('Message timeout')); }, 3000);
    function handler(raw) {
      const msg = JSON.parse(raw);
      if (predicate(msg)) { clearTimeout(timeout); ws.off('message', handler); resolve(msg); }
    }
    ws.on('message', handler);
  });
}
function connect() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`);
    ws.on('open', () => resolve(ws)); ws.on('error', reject);
  });
}
async function main() {
  for (let i = 0; ; i++) {
    try { await request('/api/health'); break; } catch (e) { if (i === 40) throw e; await new Promise(r => setTimeout(r, 100)); }
  }
  assert.equal((await request('/')).status, 200);
  assert.equal((await request('/MT5_Bridge/mt5_feeder.py')).status, 404);
  assert.equal((await request('/api/feed/disconnect')).status, 405);
  assert.equal((await request('/api/health', { headers: { Origin: 'http://example.com' } })).status, 403);
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`);
    const timer = setTimeout(() => reject(new Error('WebSocket authorization timeout')), 3000);
    ws.on('open', () => ws.send(JSON.stringify({ action: 'register_feeder', token: 'incorrect', symbols: ['USTEC'] })));
    ws.on('close', code => { clearTimeout(timer); try { assert.equal(code, 1008); resolve(); } catch (e) { reject(e); } });
    ws.on('error', reject);
  });
  const feeder = await connect();
  feeder.send(JSON.stringify({ action: 'register_feeder', token: 'isolated-test-token', symbols: ['USTEC'] }));
  feeder.send(JSON.stringify({ action: 'provider_status', status: 'connected' }));
  feeder.send(JSON.stringify({ action: 'feed_tick', price: 20000, bid: 20000, ask: 20001, vol: 3, side: 'buy', time: Date.now() }));
  feeder.send(JSON.stringify({ action: 'feed_tpo', current: {}, sessions: [], source_time_ms: Date.now() - 60000 }));
  const browser = await connect();
  const snapshotPromise = nextMessage(browser, msg => msg.type === 'price_snapshot');
  browser.send(JSON.stringify({ action: 'subscribe_symbol' }));
  const snapshot = await snapshotPromise;
  assert.equal(snapshot.action, 'price_snapshot');
  assert.equal(snapshot.price, 20000);
  // Invalid source timestamps must not become a fresh quote at receipt time.
  let invalidTicksSeen = 0;
  const countInvalid = raw => { const msg = JSON.parse(raw); if (msg.type === 'tick' && msg.price === 29999) invalidTicksSeen++; };
  browser.on('message', countInvalid);
  for (const invalidTime of [undefined, null, 0, 'invalid']) {
    feeder.send(JSON.stringify({ action: 'feed_tick', price: 29999, bid: 29999, ask: 30000, time: invalidTime }));
  }
  // A valid tick acts as an ordered barrier after the invalid messages.
  const barrier = nextMessage(browser, msg => msg.type === 'tick' && msg.price === 20002);
  feeder.send(JSON.stringify({ action: 'feed_tick', price: 20002, bid: 20002, ask: 20003, time: Date.now() + 7200000, time_utc_candidate: Date.now(), broker_timezone: 'Europe/Athens' }));
  await barrier;
  browser.off('message', countInvalid);
  assert.equal(invalidTicksSeen, 0);
  const verifySnapshot = nextMessage(browser, msg => msg.type === 'price_snapshot');
  browser.send(JSON.stringify({ action: 'subscribe_symbol' }));
  assert.equal((await verifySnapshot).price, 20002);
  browser.send(JSON.stringify({ action: 'feed_tick', price: 1, bid: 1, ask: 1 }));
  const health = JSON.parse((await request('/api/health')).body);
  assert.equal(health.providerStatus, 'connected');
  assert(health.freshness.price < 5000);
  assert(health.freshness.tpoSourceAgeMs >= 60000);
  assert.equal(health.freshness.m30, null);
  const unknownMarket = JSON.parse((await request('/api/cloud')).body);
  assert.equal(unknownMarket.quality.operable, false);
  assert(unknownMarket.quality.reasons.includes('market_status_unknown'));
  assert(unknownMarket.quality.reasons.includes('tpo_levels_invalid_or_missing'));
  assert(unknownMarket.quality.reasons.includes('m30_stale_or_invalid'));
  assert.equal(unknownMarket.convergence.operable, false);
  const marketUpdate = nextMessage(browser, msg => msg.action === 'market_status');
  feeder.send(JSON.stringify({ action: 'market_status', market_closed: true }));
  await marketUpdate;
  const closedMarket = JSON.parse((await request('/api/cloud')).body);
  assert(closedMarket.quality.reasons.includes('market_closed'));
  assert.equal(closedMarket.convergence.in_unison, false);
  const m30Update = nextMessage(browser, msg => msg.action === 'feed_m30_bars');
  feeder.send(JSON.stringify({ action: 'feed_m30_bars', bars: [{ time: Math.floor(Date.now() / 1000), open: 20000, high: 20010, low: 19990, close: 20005 }] }));
  await m30Update;
  const validTpo = { val: 19900, vah: 20100, tpoc: 20000, vpoc: 20000, delta: 0, _source_fields: ['delta'] };
  const tpoUpdate = nextMessage(browser, msg => msg.action === 'feed_tpo');
  feeder.send(JSON.stringify({ action: 'feed_tpo', current: validTpo, sessions: [validTpo], source_time_ms: Date.now() }));
  await tpoUpdate;
  const openUpdate = nextMessage(browser, msg => msg.action === 'market_status' && msg.market_closed === false);
  feeder.send(JSON.stringify({ action: 'market_status', market_closed: false }));
  await openUpdate;
  const validCloud = JSON.parse((await request('/api/cloud')).body);
  assert.equal(validCloud.quality.operable, true);
  assert(validCloud.data.current.tick_time <= Date.now());
  assert(validCloud.data.current.tick_time_broker > Date.now() + 7100000);
  const tiedTpo = { ...validTpo, vpoc: 19990, delta: -700, live_bracket: 'SELLERS IN PUSH' };
  const tiedUpdate = nextMessage(browser, msg => msg.action === 'feed_tpo' && msg.current.live_bracket === 'SELLERS IN PUSH');
  feeder.send(JSON.stringify({ action: 'feed_tpo', current: tiedTpo, sessions: [tiedTpo], source_time_ms: Date.now() }));
  await tiedUpdate;
  const tiedCloud = JSON.parse((await request('/api/cloud')).body);
  assert.equal(tiedCloud.convergence.bull_count, 2);
  assert.equal(tiedCloud.convergence.bear_count, 2);
  assert.equal(tiedCloud.convergence.direction, 'NEUTRAL');
  assert.equal(tiedCloud.convergence.in_unison, false);
  const zeroTpo = { ...validTpo, delta: 0, instDelta: 900 };
  const zeroUpdate = nextMessage(browser, msg => msg.action === 'feed_tpo' && msg.current.instDelta === 900);
  feeder.send(JSON.stringify({ action: 'feed_tpo', current: zeroTpo, sessions: [zeroTpo], source_time_ms: Date.now() }));
  await zeroUpdate;
  const zeroCloud = JSON.parse((await request('/api/cloud')).body);
  assert.equal(zeroCloud.convergence.factors.order_flow, 0);
  const missingUtc = nextMessage(browser, msg => msg.type === 'tick' && msg.price === 20003);
  feeder.send(JSON.stringify({ action: 'feed_tick', price: 20003, bid: 20003, ask: 20004, time: Date.now() + 7200000, time_utc_candidate: null }));
  await missingUtc;
  assert((JSON.parse((await request('/api/cloud')).body)).quality.reasons.includes('price_stale_or_missing'));
  const oldUtc = nextMessage(browser, msg => msg.type === 'tick' && msg.price === 20004);
  feeder.send(JSON.stringify({ action: 'feed_tick', price: 20004, bid: 20004, ask: 20005, time: Date.now() + 7200000, time_utc_candidate: Date.now() - 121000 }));
  await oldUtc;
  assert((JSON.parse((await request('/api/cloud')).body)).quality.reasons.includes('price_stale_or_missing'));
  const unavailable = nextMessage(browser, msg => msg.type === 'tpo_status' && msg.status === 'unavailable');
  feeder.send(JSON.stringify({ action: 'feed_tpo_unavailable' }));
  await unavailable;
  const unavailableCloud = JSON.parse((await request('/api/cloud')).body);
  assert.equal(unavailableCloud.quality.operable, false);
  assert(unavailableCloud.quality.reasons.includes('tpo_source_unavailable'));
  assert.equal(unavailableCloud.convergence.in_unison, false);
  const invalidTpo = { ...validTpo, _source_fields: [] };
  const invalidTpoUpdate = nextMessage(browser, msg => msg.action === 'feed_tpo' && msg.current._source_fields.length === 0);
  feeder.send(JSON.stringify({ action: 'feed_tpo', current: invalidTpo, sessions: [invalidTpo], source_time_ms: Date.now() }));
  await invalidTpoUpdate;
  const invalidCloud = JSON.parse((await request('/api/cloud')).body);
  assert.equal(invalidCloud.quality.operable, false);
  assert(invalidCloud.quality.reasons.includes('tpo_levels_invalid_or_missing'));
  feeder.send(JSON.stringify({ action: 'feed_tick', price: 20001, bid: 20001, ask: 20002, vol: 1, side: 'buy', time: Date.now() + 7200000, time_utc_candidate: Date.now() + 4000, broker_timezone: 'Europe/Athens' }));
  const futureQuote = await nextMessage(browser, msg => msg.type === 'tick' && msg.price === 20001);
  assert.equal(futureQuote.price, 20001);
  const futureHealth = JSON.parse((await request('/api/health')).body);
  assert.equal(futureHealth.freshness.priceSourceAgeMs, 0);
  assert(futureHealth.freshness.priceClockAheadMs > 7100000);
  assert.equal(futureHealth.freshness.priceUtcCandidateAgeMs, null);
  assert(futureHealth.freshness.priceUtcCandidateAheadMs > 3000);
  feeder.close(); browser.close();
  console.log('Gateway smoke test passed');
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => child.kill());
