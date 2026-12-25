'use strict';
const { FeedAdapter } = require('./adapter');
class TtAdapter extends FeedAdapter { constructor() { super('tt'); } }
module.exports = { TtAdapter };
