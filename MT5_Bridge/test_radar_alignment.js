const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const source = fs.readFileSync(require('path').join(__dirname, '..', 'main.js'), 'utf8');
const code = source.slice(source.indexOf('let _lastRadarHash'), source.indexOf('window.updateJarvisConvergenceBadge = function()'));
const elements = {};
for (const id of ['jarvisSignalBadge', 'jarvisSignalDot', 'jarvisSignalIcon', 'jarvisSignalStatusText']) {
  elements[id] = { classList: { toggle() {} }, textContent: '' };
}
const payload = { quality: { operable: true }, convergence: { status: 'CONVERGENZA BUY (3/4)', direction: 'LONG', bull_count: 3, bear_count: 1,
  factors: { order_flow: 1, dalton_structure: 1, mt5_bracket: -1, poc_offset: 1 } } };
const context = { window: {}, document: { getElementById: id => elements[id] }, Date, AbortSignal,
  fetch: async () => ({ ok: true, json: async () => payload }) };
vm.createContext(context);
vm.runInContext(code, context);
(async () => {
  context.renderGatewayRadar();
  assert.equal(elements.jarvisSignalStatusText.textContent, 'DATI NON OPERATIVI');
  await new Promise(resolve => setImmediate(resolve));
  context.renderGatewayRadar();
  assert.equal(elements.jarvisSignalStatusText.textContent, payload.convergence.status);
  assert.equal(context.window._currentRadarState.factors[2].state, 'bear');
  payload.quality.operable = false;
  context.renderGatewayRadar();
  assert.equal(elements.jarvisSignalStatusText.textContent, 'DATI NON OPERATIVI');
  assert.equal(context.window._currentRadarState.bullCount, 0);
  console.log('Radar gateway alignment tests passed');
})().catch(err => { console.error(err); process.exitCode = 1; });
