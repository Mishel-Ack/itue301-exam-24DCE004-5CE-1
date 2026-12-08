const ALLOWED_SERVICES = ['standard', 'express'];

function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body;

  if (typeof destinationCity !== 'string' || destinationCity.trim() === '') {
    return res.status(400).json({ success: false, message: 'destinationCity is required' });
  }

  if (typeof weightKg !== 'number' || Number.isNaN(weightKg)) {
    return res.status(400).json({ success: false, message: 'weightKg must be a number' });
  }

  if (!ALLOWED_SERVICES.includes(serviceType)) {
    return res.status(400).json({ success: false, message: 'serviceType must be standard or express' });
  }

  return next();
}

module.exports = validateParcel;
