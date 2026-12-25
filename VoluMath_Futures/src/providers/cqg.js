'use strict';
const { FeedAdapter } = require('./adapter');
class CqgAdapter extends FeedAdapter { constructor() { super('cqg'); } }
module.exports = { CqgAdapter };
