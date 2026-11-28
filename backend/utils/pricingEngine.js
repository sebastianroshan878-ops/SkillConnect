/**
 * SkillConnect Dynamic Pricing Engine
 * Supports 6 configurable pricing models:
 *  - per_km: Transportation & Drivers (₹30 for 1st KM + ₹15 per additional KM)
 *  - per_hour: Hourly trade services (Electrician, Plumber, Cleaner)
 *  - per_day: Daily skilled labour / shifting
 *  - fixed: Fixed-rate package jobs
 *  - starting_price: Minimum baseline with customizable scope
 *  - custom_quote: Inspection first, quotation agreed before work
 */

function calculateTransportationFare(distanceKm, config = {}) {
  const minFare = config.minFare !== undefined ? Number(config.minFare) : 30; // ₹30 for 1st KM
  const includedKm = config.includedKm !== undefined ? Number(config.includedKm) : 1;
  const perKmRate = config.perKmRate !== undefined ? Number(config.perKmRate) : 15; // ₹15 for each additional KM

  const dist = Math.max(0, Number(distanceKm) || 1);
  const additionalKm = Math.max(0, dist - includedKm);
  const providerAmount = Math.round(minFare + additionalKm * perKmRate);

  return {
    pricingModel: 'per_km',
    distanceKm: dist,
    minFare,
    includedKm,
    additionalKm,
    perKmRate,
    providerAmount,
    formulaDisplay: `${dist} KM = ₹${minFare} (1st KM) + ${additionalKm} KM × ₹${perKmRate} = ₹${providerAmount}`
  };
}

function calculateFare({
  pricingModel = 'fixed',
  categoryConfig = {},
  distanceKm = 0,
  durationHours = 1,
  durationDays = 1,
  providerBaseRate = 0,
  platformFee = 30
}) {
  let providerAmount = 0;
  let breakdown = {
    pricingModel,
    minFare: categoryConfig.minFare || 30,
    includedKm: categoryConfig.includedKm || 1,
    additionalKm: 0,
    perKmRate: categoryConfig.perKmRate || 15,
    baseFare: 0,
    platformFee: Number(platformFee) || 30,
    providerAmount: 0,
    totalAmount: 0
  };

  switch (pricingModel) {
    case 'per_km': {
      const transCalc = calculateTransportationFare(distanceKm, categoryConfig);
      providerAmount = transCalc.providerAmount;
      breakdown.additionalKm = transCalc.additionalKm;
      breakdown.minFare = transCalc.minFare;
      breakdown.perKmRate = transCalc.perKmRate;
      breakdown.baseFare = transCalc.minFare;
      break;
    }
    case 'per_hour': {
      const rate = providerBaseRate || categoryConfig.defaultHourlyRate || 150;
      const hours = Math.max(1, Number(durationHours) || 1);
      providerAmount = Math.round(rate * hours);
      breakdown.baseFare = rate;
      break;
    }
    case 'per_day': {
      const rate = providerBaseRate || categoryConfig.defaultDailyRate || 1000;
      const days = Math.max(1, Number(durationDays) || 1);
      providerAmount = Math.round(rate * days);
      breakdown.baseFare = rate;
      break;
    }
    case 'starting_price': {
      const minStarting = categoryConfig.minimumStartingPrice || 250;
      providerAmount = Math.max(minStarting, Number(providerBaseRate) || minStarting);
      breakdown.baseFare = providerAmount;
      break;
    }
    case 'custom_quote': {
      providerAmount = Number(providerBaseRate) || categoryConfig.minFare || 100;
      breakdown.baseFare = providerAmount;
      break;
    }
    case 'fixed':
    default: {
      providerAmount = Number(providerBaseRate) || categoryConfig.defaultFixedPrice || 500;
      breakdown.baseFare = providerAmount;
      break;
    }
  }

  breakdown.providerAmount = providerAmount;
  breakdown.totalAmount = Math.round(providerAmount + (Number(platformFee) || 30));

  return breakdown;
}

module.exports = {
  calculateTransportationFare,
  calculateFare
};

