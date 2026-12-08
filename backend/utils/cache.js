const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 60 });
const HUBS_KEY = 'hubs:all';

module.exports = { cache, HUBS_KEY };
