const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const texts = [];
const gradient = { addColorStop() {} };
const ctx = new Proxy({ createLinearGradient: () => gradient, fillText: text => texts.push(String(text)), measureText: text => ({ width: String(text).length * 6 }) }, {
  get: (obj, prop) => prop in obj ? obj[prop] : () => {},
  set: (obj, prop, value) => { obj[prop] = value; return true; }
});
const canvas = { width: 900, height: 600, parentElement: { clientWidth: 900, clientHeight: 600 }, getContext: () => ctx };
const window = { VOLUMATH: { ASSETS: { USTEC: { price: 100, gridStep: 1, sessions: [] } }, formatPrice: (_, p) => String(Number(p).toFixed(2)) } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'vp.js'), 'utf8'), { window, document: { getElementById: () => canvas } });
const va = window.VOLUMATH.contiguousValueArea;
const rows = [10, 0, 50, 10, 30].map(totalVol => ({ totalVol }));
const result = va(rows);
assert.equal(result.poc, 2);
assert.equal(result.high, 2);
assert.equal(result.low, 4);
assert.equal(result.accumulated, 90);
assert.equal(va([{ totalVol: 0 }]), null);
assert.equal(va([10, 20, 10].map(totalVol => ({ totalVol }))).high, 0);
const renderer = new window.VOLUMATH.VPRenderer('vp');
window.VOLUMATH.ASSETS.USTEC.sessions = [{ label: 'CURRENT SESSION', high: 100, low: 40, instDelta: 0, rawDelta: 0, footprint: {} }];
renderer.render();
assert(texts.includes('PROFILO NON DISPONIBILE'));
texts.length = 0;
window.VOLUMATH.ASSETS.USTEC.sessions[0].footprint = { '40': { v: 10, b: 6, s: 4 }, '100': { v: 20, b: 10, s: 10 } };
renderer.render();
assert(texts.some(t => t.startsWith('POC ')));
assert(texts.some(t => t.startsWith('VAL 40.00')), 'lowest price must be included in the profile');
console.log('Volume profile tests passed');
