const express = require('express');
const mongoose = require('mongoose');
const { randomInt } = require('node:crypto');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();
const statusOrder = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function findParcel(id) {
  if (mongoose.isObjectIdOrHexString(id)) {
    return Parcel.findOne({ $or: [{ _id: id }, { trackingId: id }] });
  }
  return Parcel.findOne({ trackingId: id });
}

router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;
    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({ success: false, message: 'Origin hub must exist and be operational' });
    }

    const charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1));
    const trackingId = `SP${Date.now()}${randomInt(100000, 1000000)}`;
    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity,
      weightKg,
      serviceType,
      charge
    });

    res.once('finish', async () => {
      try {
        const customer = await Customer.findById(parcel.customerId).select('email');
        if (!customer) throw new Error('Customer not found');
        parcelEvents.emit('parcel-booked', {
          trackingId: parcel.trackingId,
          destinationCity: parcel.destinationCity,
          email: customer.email
        });
      } catch (error) {
        console.error(`[NOTIFY] error ${trackingId}:`, error.message);
      }
    });
    res.status(201).json({ success: true, parcel, trackingId });
  } catch (error) {
    next(error);
  }
});

router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');
    res.json({ success: true, parcels });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await findParcel(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found' });
    }
    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the parcel owner can cancel it' });
    }

    const updatedParcel = await Parcel.findOneAndUpdate(
      { _id: parcel.id, status: 'booked' },
      { status: 'cancelled' },
      { returnDocument: 'after' }
    );
    if (!updatedParcel) {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
    }
    res.json({ success: true, parcel: updatedParcel });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const parcel = await findParcel(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found' });
    }

    const { status } = req.body || {};
    const currentIndex = statusOrder.indexOf(parcel.status);
    const nextStatus = statusOrder[currentIndex + 1];
    if (currentIndex === -1 || !nextStatus || status !== nextStatus) {
      return res.status(400).json({ success: false, message: 'Only the next delivery status is allowed' });
    }

    const updatedParcel = await Parcel.findOneAndUpdate(
      { _id: parcel.id, status: parcel.status },
      { status },
      { returnDocument: 'after' }
    );
    if (!updatedParcel) {
      return res.status(400).json({ success: false, message: 'Parcel status has changed' });
    }
    res.json({ success: true, parcel: updatedParcel });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
