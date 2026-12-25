'use strict';
const { CqgAdapter } = require('./providers/cqg');
const { RithmicAdapter } = require('./providers/rithmic');
const factories = Object.freeze({ cqg: () => new CqgAdapter(), rithmic: () => new RithmicAdapter() });
function createAdapter(provider) {
  if (!Object.hasOwn(factories, provider)) throw new Error('Fornitore futures non supportato');
  return factories[provider]();
}
function providers() { return Object.keys(factories).map(name => createAdapter(name).status()); }
module.exports = { createAdapter, providers };
