export interface PricingConfig {
  defaultBasePerNight: number;
  adultMultiplier: number;
  childMultiplier: number;
  seniorMultiplier: number;
  infantMultiplier: number;
  hotelMarkupPercent: number;
  activityMarkupPercent: number;
  transferMarkupPercent: number;
  taxPercent: number;
}

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  defaultBasePerNight: 0,
  adultMultiplier: 1,
  childMultiplier: 0.5,
  seniorMultiplier: 0.85,
  infantMultiplier: 0,
  hotelMarkupPercent: 10,
  activityMarkupPercent: 10,
  transferMarkupPercent: 10,
  taxPercent: 5,
};

export interface TripPriceBreakdown {
  hotelsRaw: number;
  activitiesRaw: number;
  transfersRaw: number;
  baseFallback: number;
  markupAmount: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  effectivePax: number;
}

export function normalizePricingConfig(raw?: Partial<PricingConfig> | null): PricingConfig {
  const num = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  return {
    defaultBasePerNight: num(raw?.defaultBasePerNight, DEFAULT_PRICING_CONFIG.defaultBasePerNight),
    adultMultiplier: num(raw?.adultMultiplier, DEFAULT_PRICING_CONFIG.adultMultiplier),
    childMultiplier: num(raw?.childMultiplier, DEFAULT_PRICING_CONFIG.childMultiplier),
    seniorMultiplier: num(raw?.seniorMultiplier, DEFAULT_PRICING_CONFIG.seniorMultiplier),
    infantMultiplier: num(raw?.infantMultiplier, DEFAULT_PRICING_CONFIG.infantMultiplier),
    hotelMarkupPercent: num(raw?.hotelMarkupPercent, DEFAULT_PRICING_CONFIG.hotelMarkupPercent),
    activityMarkupPercent: num(raw?.activityMarkupPercent, DEFAULT_PRICING_CONFIG.activityMarkupPercent),
    transferMarkupPercent: num(raw?.transferMarkupPercent, DEFAULT_PRICING_CONFIG.transferMarkupPercent),
    taxPercent: num(raw?.taxPercent, DEFAULT_PRICING_CONFIG.taxPercent),
  };
}

export function calculateTripPrice(
  days: {
    hotels?: { priceBase?: number }[];
    activities?: { priceBase?: number }[];
    transfers?: { priceBase?: number }[];
  }[],
  pax: { adults?: number; children?: number; infants?: number; seniorCitizens?: number },
  configInput?: Partial<PricingConfig> | null
): TripPriceBreakdown {
  const cfg = normalizePricingConfig(configInput);
  const adults = Math.max(0, Number(pax?.adults) || 0);
  const children = Math.max(0, Number(pax?.children) || 0);
  const infants = Math.max(0, Number(pax?.infants) || 0);
  const seniors = Math.max(0, Number(pax?.seniorCitizens) || 0);

  const effectivePax =
    adults * cfg.adultMultiplier +
    children * cfg.childMultiplier +
    seniors * cfg.seniorMultiplier +
    infants * cfg.infantMultiplier;

  const safeDays = Array.isArray(days) ? days : [];

  let hotelsRaw = 0;
  let activitiesRaw = 0;
  let transfersRaw = 0;

  for (const d of safeDays) {
    hotelsRaw += (Array.isArray(d?.hotels) ? d.hotels : []).reduce(
      (sum, h) => sum + (Number(h?.priceBase) || 0),
      0
    );
    activitiesRaw += (Array.isArray(d?.activities) ? d.activities : []).reduce(
      (sum, a) => sum + (Number(a?.priceBase) || 0) * effectivePax,
      0
    );
    transfersRaw += (Array.isArray(d?.transfers) ? d.transfers : []).reduce(
      (sum, t) => sum + (Number(t?.priceBase) || 0),
      0
    );
  }

  const baseFallback =
    hotelsRaw === 0 && activitiesRaw === 0 && transfersRaw === 0
      ? safeDays.length * cfg.defaultBasePerNight * Math.max(1, adults)
      : 0;

  const hotelMarkup = (hotelsRaw * cfg.hotelMarkupPercent) / 100;
  const activityMarkup = (activitiesRaw * cfg.activityMarkupPercent) / 100;
  const transferMarkup = (transfersRaw * cfg.transferMarkupPercent) / 100;
  const markupAmount = Math.round(hotelMarkup + activityMarkup + transferMarkup);

  const subtotal = Math.round(hotelsRaw + activitiesRaw + transfersRaw + baseFallback + markupAmount);
  const taxAmount = Math.round((subtotal * cfg.taxPercent) / 100);
  const total = subtotal + taxAmount;

  return {
    hotelsRaw: Math.round(hotelsRaw),
    activitiesRaw: Math.round(activitiesRaw),
    transfersRaw: Math.round(transfersRaw),
    baseFallback: Math.round(baseFallback),
    markupAmount,
    subtotal,
    taxAmount,
    total,
    effectivePax,
  };
}
