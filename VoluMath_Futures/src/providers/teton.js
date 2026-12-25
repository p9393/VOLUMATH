'use strict';
const { FeedAdapter } = require('./adapter');
class TetonAdapter extends FeedAdapter { constructor() { super('teton'); } }
module.exports = { TetonAdapter };
