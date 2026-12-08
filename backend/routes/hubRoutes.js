const express = require('express');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const hubs = await Hub.find();
    res.json({ success: true, hubs });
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
    res.json({ success: true, hub });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
