const express = require('express');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { cache, HUBS_KEY } = require('../utils/cache');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const cached = cache.get(HUBS_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, data: cached });
    }

    const hubs = await Hub.find().sort({ city: 1, name: 1 }).lean();
    cache.set(HUBS_KEY, hubs);
    res.set('X-Cache', 'MISS');
    return res.status(200).json({ success: true, data: hubs });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({ success: false, message: 'Hub not found' });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();
    cache.del(HUBS_KEY);

    return res.status(200).json({ success: true, data: hub });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
