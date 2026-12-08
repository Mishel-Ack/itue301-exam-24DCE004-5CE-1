const express = require('express');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const { computeCharge } = require('../utils/charge');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

router.post('/', authGuard, authorize('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId) {
      return res.status(400).json({ success: false, message: 'originHubId is required' });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub || hub.isOperational === false) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist or is not operational'
      });
    }

    const charge = computeCharge(weightKg, serviceType);
    const trackingId = `SP${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge
    });

    const customer = await Customer.findById(req.user.id).select('email');
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : ''
    });

    return res.status(201).json({ success: true, data: parcel });
  } catch (err) {
    return next(err);
  }
});

router.get('/my', authGuard, authorize('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({ success: true, data: parcels });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found' });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own parcel' });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only a booked parcel can be cancelled' });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    return res.status(200).json({ success: true, data: parcel });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res, next) => {
  try {
    const nextStatus = req.body.status;
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found' });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    const nextIndex = FLOW.indexOf(nextStatus);
    if (currentIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: 'Status can only move one step forward: booked → in-transit → out-for-delivery → delivered'
      });
    }

    parcel.status = nextStatus;
    await parcel.save();
    return res.status(200).json({ success: true, data: parcel });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
