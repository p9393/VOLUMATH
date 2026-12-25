'use strict';

/** Interfaccia comune; un'integrazione reale deve implementare ogni metodo. */
class FeedAdapter {
  constructor(provider) { this.provider = provider; }
  async connect() { throw new Error(`${this.provider}: integrazione non disponibile`); }
  async subscribe() { throw new Error(`${this.provider}: integrazione non disponibile`); }
  async disconnect() { }
  status() { return { provider: this.provider, state: 'not_implemented', live: false }; }
}
module.exports = { FeedAdapter };
