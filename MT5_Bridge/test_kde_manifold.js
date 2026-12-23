// Numerical checks of the displayed Gaussian surface, not a trading backtest.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const window = { VOLUMATH: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'tpo.js'), 'utf8'), { window });
const build = window.VOLUMATH.buildKdeManifoldMesh;
const center = mesh => mesh.meshVertices[13][12];
const near = (a, b, tolerance = 1e-5) => assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b}`);

// Independent scalar reference for the visual kernel and current cutoff.
function reference(points, maxVol, x, y) {
  const scale = Math.max(15, (maxVol || 2500) * 0.25);
  let density = 0, zsum = 0;
  for (const p of points) {
    if (p.vol < (maxVol || 0) * 0.02) continue;
    const r2 = ((x - p.mx) / 48) ** 2 + ((y - p.my) / 36) ** 2;
    if (r2 < 9) {
      const weight = Math.exp(-r2 / 2) * p.vol / scale;
      density += weight;
      zsum += p.mz * weight;
    }
  }
  return { density, z: zsum / Math.max(density, 0.28) + Math.min(85, density * 14) };
}

const points = [{ mx: 0, my: 0, mz: 10, vol: 100 }, { mx: 48, my: 0, mz: -10, vol: 50 }];
const mesh = build({ points, maxPointVol: 100 });
assert.equal(mesh.meshVertices.length, 27);
assert.equal(mesh.meshFaces.length, 624);
const expected = reference(points, 100, 0, 0);
near(center(mesh).density, expected.density);
near(center(mesh).z, expected.z);
// Separated peaks remain identifiable on the actual grid; a heavier peak has
// higher density when the other points lie outside the truncated kernel.
for (const xs of [[0], [-300, 300], [-300, 0, 300]]) {
  const peaks = xs.map((x, i) => ({ mx: x, my: 0, mz: 0, vol: 25 * (i + 1) }));
  const peakMesh = build({ points: peaks, maxPointVol: 100 });
  for (const column of peakMesh.meshVertices) {
    for (const vertex of column) {
      const ref = reference(peaks, 100, vertex.x, vertex.y);
      near(vertex.density, ref.density);
      near(vertex.z, ref.z);
    }
  }
}
// Compare every vertex, including boundaries and points outside the viewport.
const diverse = Array.from({ length: 100 }, (_, i) => ({
  mx: (i * 71 % 1100) - 550, my: (i * 47 % 700) - 350,
  mz: (i % 11) - 5, vol: 25 * (1 + i % 4)
}));
const diverseMesh = build({ points: diverse, maxPointVol: 100 });
for (const column of diverseMesh.meshVertices) {
  for (const vertex of column) {
    const ref = reference(diverse, 100, vertex.x, vertex.y);
    near(vertex.density, ref.density);
    near(vertex.z, ref.z);
  }
}
near(center(build({ points: [], maxPointVol: 0 })).density, 0);
// A vanishingly small contribution cannot create a full-height Z spike.
const weakPoint = { mx: 0, my: 0, mz: 100, vol: 0.001 };
const weakVertex = center(build({ points: [weakPoint], maxPointVol: 0 }));
assert.ok(Math.abs(weakVertex.z) < 0.1, `weak kernel spike: ${weakVertex.z}`);
const normalPoint = { mx: 0, my: 0, mz: 20, vol: 100 };
near(center(build({ points: [normalPoint], maxPointVol: 100 })).z, 76);
const cutoff = build({ points: [{ mx: 0, my: 0, mz: 0, vol: 1 }], maxPointVol: 100 });
near(center(cutoff).density, 0);

// Same point set in different order must not change its density or height.
const high = { mx: 0, my: 0, mz: 4, vol: 100 };
const low = { mx: 400, my: 200, mz: -4, vol: 100 };
const large = Array.from({ length: 1502 }, (_, i) => i % 2 ? high : low);
const a = center(build({ points: large, maxPointVol: 100 }));
const b = center(build({ points: [...large].reverse(), maxPointVol: 100 }));
near(a.density, b.density);
near(a.z, b.z);
console.log('KDE manifold numerical tests passed');