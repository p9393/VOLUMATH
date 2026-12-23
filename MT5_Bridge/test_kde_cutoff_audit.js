const assert = require('assert');
const { spawnSync } = require('child_process');
const path = require('path');
const audit = path.join(__dirname, 'audit_kde_cutoff.js');
function run(footprint) {
  const bars = [{ time: 1800000000, bracket_idx: 0, open: 100, high: 101,
    low: 99, close: 100, vol: 101, footprint }];
  const p = spawnSync(process.execPath, [audit], { input: JSON.stringify(bars), encoding: 'utf8' });
  assert.equal(p.status, 0, p.stderr);
  return JSON.parse(p.stdout);
}
const strong = { p: 100, v: 100, b: 50, s: 50, d: 0 };
const weak = { p: 101, v: 1, b: 1, s: 0, d: 1 };
const baseline = run([strong]);
assert.equal(baseline.excludedPoints, 0);
assert.ok(baseline.relativeGridDensityDifference < 1e-12);
const filtered = run([strong, weak]);
assert.equal(filtered.excludedPoints, 1);
assert.equal(filtered.excludedWeight, 1);
assert.ok(filtered.changedVertices > 0);
assert.ok(filtered.relativeGridDensityDifference > 0);
console.log('KDE cutoff audit tests passed');