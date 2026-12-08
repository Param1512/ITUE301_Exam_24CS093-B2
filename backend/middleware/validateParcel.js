const mongoose = require('mongoose');

module.exports = function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType = 'standard', originHubId } = req.body || {};
  const errors = [];

  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    errors.push('destinationCity is required');
  }
  if (!Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 30) {
    errors.push('weightKg must be a number between 0.1 and 30');
  }
  if (!['standard', 'express'].includes(serviceType)) {
    errors.push('serviceType must be standard or express');
  }
  if (typeof originHubId !== 'string' || !mongoose.isObjectIdOrHexString(originHubId)) {
    errors.push('originHubId must be a valid ObjectId');
  }

  if (errors.length) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  next();
};
