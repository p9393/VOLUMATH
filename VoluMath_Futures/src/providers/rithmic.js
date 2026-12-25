'use strict';
const { FeedAdapter } = require('./adapter');
class RithmicAdapter extends FeedAdapter { constructor() { super('rithmic'); } }
module.exports = { RithmicAdapter };
