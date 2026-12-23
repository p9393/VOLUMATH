const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const context = { window: { VOLUMATH: {} }, console, setInterval() {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8'), context);
const measure = vm.runInContext('measureTopologyProfile', context);
const classify = context.window.VOLUMATH.computeTopologicalClassification;
function profile(centers, scale = 1) {
  const result = {};
  for (let i = 0; i < 120; i++) {
    const v = centers.reduce((sum, center) => sum + 100 * Math.exp(-((i - center) ** 2) / 65), 0) + 0.01;
    result[i] = { v: v * scale };
  }
  return result;
}
assert.equal(measure({ 1: { v: 5 } }), null);
assert.equal(measure(Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i < 6 ? i : i + 100, { v: 1 }]))), null, 'sparse profile is insufficient');
assert.equal(measure(profile([60])).lobes, 1);
assert.equal(measure(profile([30, 90])).lobes, 2);
assert.equal(measure(profile([18, 60, 102])).lobes, 3);
assert.equal(measure(profile([0])).lobes, 1, 'a peak at the edge remains a valid lobe');
assert.equal(measure(profile([30, 90], 100)).lobes, 2);
const session = { high: 119, low: 1, vah: 90, val: 30, vpoc: 60, vol: 50000, delta: 0, footprint: profile([30, 90]) };
const asset = { tickSize: 1 };
const first = classify(asset, session, 60);
assert.equal(first.metrics.profileLobes, 2);
assert.ok(first.scores.hourglass > first.scores.trilobe);
for (let i = 0; i < 100; i++) classify(asset, session, 60);
assert.ok(Math.abs(Object.values(asset._topoScores).reduce((a, b) => a + b, 0) - 100) < 0.001);
assert.equal(classify({ tickSize: 1 }, { ...session, footprint: {} }, 60).metrics.profileAvailable, false);
const reference = classify({ tickSize: 1 }, { ...session, delta: 5000 }, 60);
const scaled = classify({ tickSize: 1 }, { ...session, vol: 100000, delta: 10000, footprint: profile([30, 90], 2) }, 60);
assert.deepStrictEqual({ ...reference.scores }, { ...scaled.scores }, 'relative flow is invariant to a change of volume units');
console.log('Topology profile and score tests passed');
