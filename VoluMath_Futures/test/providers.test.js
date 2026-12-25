'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createAdapter, providers } = require('../src');
test('i fornitori non dichiarano dati live prima dell integrazione', async () => {
  assert.deepEqual(providers().map(p => p.provider), ['cqg', 'tt', 'rithmic', 'teton']);
  for (const p of providers()) {
    assert.equal(p.state, 'not_implemented');
    assert.equal(p.live, false);
    await assert.rejects(createAdapter(p.provider).connect(), /integrazione non disponibile/);
  }
});
test('rifiuta fornitori sconosciuti', () => {
  assert.throws(() => createAdapter('unknown'), /non supportato/);
  assert.throws(() => createAdapter('constructor'), /non supportato/);
});
