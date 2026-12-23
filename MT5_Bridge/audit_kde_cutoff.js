// Read reconstructed M30 bars as JSON from stdin. No gateway or MT5 connection.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const bars = JSON.parse(fs.readFileSync(0, 'utf8'));
if (!Array.isArray(bars) || !bars.length) throw new Error('Expected nonempty bars array');
const prices = bars.flatMap(b => b.footprint.map(p => p.p));
if (!prices.length) throw new Error('No footprint levels');
const asset = { price: prices[prices.length - 1], tickSize: 0.01, gridStep: 1,
  sessions: [{ low: Math.min(...prices), high: Math.max(...prices) }] };
const window = { VOLUMATH: { ASSETS: { USTEC: asset } }, ASSETS: { USTEC: asset }, m30Bars: bars };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'tpo.js'), 'utf8'), { window });
const cloud = window.VOLUMATH.generateQuantumPointCloud('USTEC');
const filtered = window.VOLUMATH.buildKdeManifoldMesh(cloud);
// Same scale, geometry and kernel, omitting only the min-volume cutoff.
const scale = Math.max(15, (cloud.maxPointVol || 2500) * 0.25);
let sumFull = 0, sumDiff = 0, maxDiff = 0, maxZDiff = 0, changed = 0;
let maxZVertex = null;
const fullVertices = [];
for (const col of filtered.meshVertices) for (const vertex of col) {
  let density = 0, zsum = 0;
  for (const point of cloud.points) {
    // Match the Float32 storage used by the production mesh.
    const x = Math.fround(point.mx), y = Math.fround(point.my), z = Math.fround(point.mz);
    const amplitude = Math.fround(point.vol / scale);
    const r2 = ((vertex.x - x) / 48) ** 2 + ((vertex.y - y) / 36) ** 2;
    if (r2 < 9) { const w = Math.exp(-r2 / 2) * amplitude; density += w; zsum += z * w; }
  }
  const z = zsum / Math.max(density, 0.28) + Math.min(85, density * 14);
  const diff = Math.abs(density - vertex.density);
  sumFull += density; sumDiff += diff; maxDiff = Math.max(maxDiff, diff);
  const zDiff = Math.abs(z - vertex.z);
  if (zDiff > maxZDiff) {
    maxZDiff = zDiff;
    maxZVertex = { x: vertex.x, y: vertex.y, densityWithCutoff: vertex.density, densityWithoutCutoff: density };
  }
  if (diff > 1e-9) changed++;
  fullVertices.push({ density, z });
}
let visibleEither = 0, visibilityChanged = 0, maxVisibleZDifference = 0;
for (let ix = 0; ix < 26; ix++) for (let iy = 0; iy < 24; iy++) {
  const index = ix * 24 + iy;
  if (index % 2) continue; // Matches the current renderer's face stride.
  const face = filtered.meshFaces[index];
  const ids = [ix * 25 + iy, (ix + 1) * 25 + iy, (ix + 1) * 25 + iy + 1, ix * 25 + iy + 1];
  const fullAvg = ids.reduce((sum, id) => sum + fullVertices[id].density, 0) / 4;
  const oldVisible = face.avgD >= 0.28, fullVisible = fullAvg >= 0.28;
  if (oldVisible !== fullVisible) visibilityChanged++;
  if (oldVisible || fullVisible) {
    visibleEither++;
    for (let j = 0; j < 4; j++) maxVisibleZDifference = Math.max(maxVisibleZDifference,
      Math.abs(face.corners[j].z - fullVertices[ids[j]].z));
  }
}
const threshold = cloud.maxPointVol * 0.02;
const excluded = cloud.points.filter(p => p.vol < threshold);
console.log(JSON.stringify({ points: cloud.points.length, maxPointVol: cloud.maxPointVol,
  excludedPoints: excluded.length, excludedWeight: excluded.reduce((s,p) => s+p.vol,0),
  totalWeight: cloud.points.reduce((s,p) => s+p.vol,0), vertices: 675, changedVertices: changed,
  relativeGridDensityDifference: sumFull ? sumDiff / sumFull : 0,
  maxDensityDifference: maxDiff, maxVisualZDifference: maxZDiff, maxZVertex,
  visibleFacesEither: visibleEither, visibilityChangedFaces: visibilityChanged, maxVisibleZDifference }, null, 2));