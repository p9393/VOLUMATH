const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const asset = { price: 100, tickSize: 0.01, gridStep: 1, sessions: [{ high: 102, low: 98, vpoc: 100, vah: 101, val: 99 }] };
const window = { VOLUMATH: { ASSETS: { USTEC: asset } }, ASSETS: { USTEC: asset } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'tpo.js'), 'utf8'), { window });
const generate = window.VOLUMATH.generateQuantumPointCloud;
const bar = { time: 1800000000, bracket_idx: 0, low: 98, high: 102, open: 99, close: 101, vol: 10 };
window.m30Bars = [bar];
let data = generate('USTEC');
assert.equal(data.points.length, 0, 'OHLC without footprint must not invent clusters');
assert.equal(data.rawPoints.length, 0);
assert.equal(data._isRealData, false);
window.m30Bars = [{ ...bar, footprint: [{ p: 100, v: 7, b: 4, s: 3, d: 1 }] }];
data = generate('USTEC');
assert.equal(data.points.length, 1);
assert.equal(data.points[0].vol, 7);
assert.equal(data.totalSessionVol, 7);
assert.equal(data._isRealData, true);
asset.sessions[0] = { high: 102, low: 98, confluent_poc: 101.5, vpoc: 0, vah: 0, val: 0 };
window.m30Bars = [{ ...bar, footprint: [
  { p: 98, v: 10, b: 5, s: 5, d: 0 },
  { p: 99, v: 40, b: 20, s: 20, d: 0 },
  { p: 100, v: 20, b: 10, s: 10, d: 0 },
  { p: 101, v: 30, b: 15, s: 15, d: 0 }
] }];
data = generate('USTEC');
assert.equal(data.pocPrice, 101.5, 'keep valid indicator POC');
assert.equal(data.pocSource, 'indicator');
assert.equal(data.valueAreaSource, 'footprint');
assert.equal(data.valPrice, 99);
assert.equal(data.vahPrice, 101);
asset.sessions[0] = { high: 102, low: 98, vpoc: 0, vah: 0, val: 0 };
window.m30Bars = [bar];
data = generate('USTEC');
assert.equal(data.pocSource, 'unavailable');
assert.equal(data.valueAreaSource, 'unavailable');
assert.equal(data.pocPrice, 0);
assert.equal(data.vahPrice, 0);
assert.equal(data.valPrice, 0);
console.log('3D cloud data test passed');
