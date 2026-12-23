const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const window = { VOLUMATH: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'tpo.js'), 'utf8'), { window });
const proto = window.VOLUMATH.TPORenderer.prototype;
const drawn = [], texts = [];
const ctx = { save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
  moveTo() {}, lineTo() {}, closePath() {}, fillRect() {}, strokeRect() {},
  fillText(text) { texts.push(text); }, drawImage(sprite) { drawn.push(sprite); } };
const renderer = { ctx, cloudMode: 'modo1', colorMode: 'normal', cloudDensity: 1,
  _sprites: { vpoc: 'theme-poc', referencePoc: 'gold', bracketPoc: 'violet', buy: 'buy', sell: 'sell' },
  project3D(x) { return { visible: true, sx: x, sy: 0, scale: 1, depth: 0 }; },
  _renderSynapticFilaments() {}, _renderOnCanvasModeHud: proto._renderOnCanvasModeHud };
const base = { price: 100, vol: 10, delta: 0, mx: 0, mz: 0, isBuyDominant: true };
const points = [
  { ...base, mx: 10, isVpoc: true, isBracketVpoc: true },
  { ...base, mx: 20, isBracketVpoc: true, isVoid: true, vol: 1 },
  { ...base, mx: 30 },
];
const data = { points, clusterPoints: points, maxPointVol: 100,
  cfg: { name: 'USTEC', step: 0.25, basePrice: 100 }, minPrice: 98, maxPrice: 102 };
data.rawPoints = points;
for (const mode of ['modo1', 'modo2', 'modo3', 'raw']) {
  drawn.length = 0;
  texts.length = 0;
  renderer.cloudMode = mode;
  proto._renderPointCloudParticles.call(renderer, 800, 600, data);
  assert.deepStrictEqual(drawn, mode === 'modo2' ? ['gold', 'violet'] : ['gold', 'violet', 'buy'], mode);
  assert.ok(texts.some(t => t.includes('Oro: POC riferimento') && t.includes('Viola: massimo M30')), mode);
}
console.log('POC color and legend tests passed for all cloud modes');
