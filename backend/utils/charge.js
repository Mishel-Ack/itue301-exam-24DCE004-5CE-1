function computeCharge(weightKg, serviceType) {
  const base = 50 + 20 * Number(weightKg);
  const amount = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(amount);
}

module.exports = { computeCharge };
