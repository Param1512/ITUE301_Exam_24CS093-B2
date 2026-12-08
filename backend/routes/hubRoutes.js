const express = require('express');
const Hub = require('../models/Hub');
const cache = require('../cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const hubsCacheKey = 'hubs:all';
let hubsVersion = 0;

router.get('/', async (req, res, next) => {
  try {
    const cachedResponse = cache.get(hubsCacheKey);
    if (cachedResponse) {
      return res.set('X-Cache', 'HIT').json(cachedResponse);
    }

    const version = hubsVersion;
    const hubs = await Hub.find().lean();
    const response = { success: true, hubs };
    // A PATCH may have invalidated the cache while this query was running.
    if (version === hubsVersion) cache.set(hubsCacheKey, response);
    res.set('X-Cache', 'MISS').json(response);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const hub = await Hub.findByIdAndUpdate(
      req.params.id,
      [{ $set: { isOperational: { $not: ['$isOperational'] } } }],
      { returnDocument: 'after', updatePipeline: true }
    );
    if (!hub) {
      return res.status(404).json({ success: false, message: 'Hub not found' });
    }
    hubsVersion++;
    cache.del(hubsCacheKey);
    res.json({ success: true, hub });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
