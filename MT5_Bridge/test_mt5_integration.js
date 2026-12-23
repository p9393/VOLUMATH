// Isolated read-only MT5 integration check; leaves the existing gateway alone.
const { spawn } = require('child_process');
const http = require('http');
const assert = require('assert');
const port = 18889;
const child = spawn(process.execPath, ['server.js'], {
  cwd: __dirname,
  env: { ...process.env, VOLUMATH_PORT: String(port), VOLUMATH_DISABLE_AUTO_FEED: '0' },
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'pipe']
});
let logs = '';
let started = false;
child.stdout.on('data', data => { logs += data; if (logs.includes('Porta HTTP/WS:')) started = true; });
child.stderr.on('data', data => { logs += data; });
function request(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, method, timeout: 2000 }, res => {
      let body = ''; res.on('data', chunk => body += chunk);
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
    });
    req.on('error', reject); req.on('timeout', () => req.destroy(new Error('request timeout'))); req.end();
  });
}
async function main() {
  let health;
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Gateway exited: ${logs}`);
    if (started) { try { health = await request('/api/health'); if (health.providerStatus === 'connected' && health.hasM30) break; } catch (_) {} }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert(health && health.providerStatus === 'connected', `MT5 feeder did not connect: ${logs}`);
  assert(health.hasM30, `MT5 M30 bars not received: ${logs}`);
  assert(health.hasPrice && (health.freshness.priceSourceAgeMs != null || health.freshness.priceClockAheadMs != null), `MT5 quote snapshot not received: ${logs}`);
  console.log('MT5 integration passed:', JSON.stringify({ providerStatus: health.providerStatus, hasM30: health.hasM30, hasTpo: health.hasTpo, freshness: health.freshness }));
}
main().catch(err => { console.error(err.message); process.exitCode = 1; }).finally(async () => {
  if (started) { try { await request('/api/feed/disconnect', 'POST'); } catch (_) {} }
  child.kill();
});
