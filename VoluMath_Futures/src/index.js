'use strict';
const { CqgAdapter } = require('./providers/cqg');
const { RithmicAdapter } = require('./providers/rithmic');
const { TtAdapter } = require('./providers/tt');
const { TetonAdapter } = require('./providers/teton');
const factories = Object.freeze({ cqg: () => new CqgAdapter(), tt: () => new TtAdapter(), rithmic: () => new RithmicAdapter(), teton: () => new TetonAdapter() });
function createAdapter(provider) {
  if (!Object.hasOwn(factories, provider)) throw new Error('Fornitore futures non supportato');
  return factories[provider]();
}
function providers() { return Object.keys(factories).map(name => createAdapter(name).status()); }
module.exports = { createAdapter, providers };
