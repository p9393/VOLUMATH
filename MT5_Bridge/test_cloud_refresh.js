// Tests the real renderer reload method without a canvas, browser or MT5.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const asset = { price: 100, tickSize: 0.01, gridStep: 1,
  sessions: [{ high: 102, low: 98, vpoc: 100, vah: 101, val: 99 }] };
const window = { VOLUMATH: { ASSETS: { USTEC: asset } }, ASSETS: { USTEC: asset } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'tpo.js'), 'utf8'), { window });
const reload = window.VOLUMATH.TPORenderer.prototype._reloadDataset;
const renderer = { asset: 'USTEC', tf: 'M30', activeArchetype: 'ellipsoid', _syncDomHud() {} };
const bar = { time: 1800000000, bracket_idx: 0, low: 98, high: 102, open: 99,
  close: 101, vol: 10, fp_vol: 10, delta: 0,
  footprint: [{ p: 99, v: 5, b: 3, s: 2, d: 1 }, { p: 101, v: 5, b: 2, s: 3, d: -1 }] };
window.m30Bars = [bar];
assert.equal(reload.call(renderer), true);
const first = renderer.cloudData;
assert.equal(reload.call(renderer), undefined);
assert.strictEqual(renderer.cloudData, first, 'unchanged inputs should not rebuild');
// Preserve volume/delta totals and array identity while changing the footprint.
bar.footprint[0].v = 6; bar.footprint[1].v = 4;
reload.call(renderer);
assert.notStrictEqual(renderer.cloudData, first, 'redistributed footprint must rebuild');
assert.equal(renderer.cloudData.points[0].vol, 6);
const second = renderer.cloudData;
bar.high = 103;
reload.call(renderer);
assert.notStrictEqual(renderer.cloudData, second, 'corrected OHLC must rebuild');
const third = renderer.cloudData;
window.m30Bars = [];
reload.call(renderer);
assert.strictEqual(renderer.cloudData, third, 'temporary missing data preserves the existing cloud');

// Exercise the actual feed-to-renderer dispatch block with a stub renderer.
const engineSource = fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8');
const start = engineSource.indexOf("        if (window.tpoRenderer && typeof window.tpoRenderer._reloadDataset === 'function') {");
const end = engineSource.indexOf('\n      }\n      return;', start);
assert.ok(start >= 0 && end > start, 'feed dispatch block must exist');
const dispatch = engineSource.slice(start, end);
let calls = 0, renders = 0, changed = false;
const dispatchWindow = { tpoRenderer: { _reloadDataset() { calls++; return changed; },
  requestRender() { renders++; } } };
vm.runInNewContext(dispatch, { window: dispatchWindow });
assert.equal(calls, 1);
assert.equal(renders, 0);
changed = true;
vm.runInNewContext(dispatch, { window: dispatchWindow });
assert.equal(calls, 2);
assert.equal(renders, 1);
console.log('3D cloud refresh test passed');