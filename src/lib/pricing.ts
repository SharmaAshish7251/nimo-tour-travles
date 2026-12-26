export type PricingRuleType =
  | "seasonal"
  | "early_bird"
  | "last_minute"
  | "group_discount"
  | "weekend"
  | "destination"
  | "promo_code";

export type PricingRuleAction =
  | "discount_percent"
  | "markup_percent"
  | "discount_flat"
  | "markup_flat";

export interface PricingRuleConditions {
  destinations?: string[];
  minPax?: number;
  maxPax?: number;
  minNights?: number;
  maxNights?: number;
  minLeadDays?: number;
  maxLeadDays?: number;
  startDate?: string;
  endDate?: string;
  promoCode?: string;
}

export interface PricingRule {
  id: string;
  name: string;
  description?: string;
  ruleType: PricingRuleType;
  action: PricingRuleAction;
  value: number;
  priority: number;
  isActive: boolean;
  conditions: PricingRuleConditions;
}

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
  minPriceFloor: number;
  maxPriceCeiling: number;
  rules: PricingRule[];
}

export const DEFAULT_PRICING_RULES: PricingRule[] = [
  {
    id: "rule-early-bird-30",
    name: "Early Bird 30+ Days",
    description: "Automatic 8% discount for bookings made 30 or more days before departure.",
    ruleType: "early_bird",
    action: "discount_percent",
    value: 8,
    priority: 10,
    isActive: true,
    conditions: { minLeadDays: 30 },
  },
  {
    id: "rule-group-4plus",
    name: "Group Saver (4+ Travellers)",
    description: "Encourage family and friend bookings with 6% off groups of 4 or more.",
    ruleType: "group_discount",
    action: "discount_percent",
    value: 6,
    priority: 20,
    isActive: true,
    conditions: { minPax: 4 },
  },
  {
    id: "rule-peak-dec-jan",
    name: "Winter Peak Season",
    description: "12% seasonal surcharge for high-demand December & January departures.",
    ruleType: "seasonal",
    action: "markup_percent",
    value: 12,
    priority: 5,
    isActive: true,
    conditions: { startDate: "2026-12-15", endDate: "2027-01-10" },
  },
  {
    id: "rule-weekend-dep",
    name: "Weekend Departure Surcharge",
    description: "Small 5% peak fee for Friday–Sunday starts.",
    ruleType: "weekend",
    action: "markup_percent",
    value: 5,
    priority: 30,
    isActive: false,
    conditions: {},
  },
  {
    id: "rule-promo-nimo10",
    name: "Welcome Coupon (NIMO10)",
    description: "10% off when customer enters promo code NIMO10.",
    ruleType: "promo_code",
    action: "discount_percent",
    value: 10,
    priority: 40,
    isActive: true,
    conditions: { promoCode: "NIMO10" },
  },
  {
    id: "rule-dubai-special",
    name: "Dubai Summer Flat Bonus",
    description: "Flat INR 2,500 savings on Dubai itineraries of 3+ nights.",
    ruleType: "destination",
    action: "discount_flat",
    value: 2500,
    priority: 25,
    isActive: true,
    conditions: { destinations: ["Dubai"], minNights: 3 },
  },
];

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
  minPriceFloor: 0,
  maxPriceCeiling: 0,
  rules: DEFAULT_PRICING_RULES,
};

export interface AppliedPricingRule {
  id: string;
  name: string;
  ruleType: PricingRuleType;
  action: PricingRuleAction;
  value: number;
  deltaAmount: number; // negative = discount, positive = surcharge
}

export interface TripPriceBreakdown {
  hotelsRaw: number;
  activitiesRaw: number;
  transfersRaw: number;
  baseFallback: number;
  markupAmount: number;
  baseSubtotal: number;
  appliedRules: AppliedPricingRule[];
  rulesDelta: number;
  guardrailApplied: "floor" | "ceiling" | null;
  subtotal: number;
  taxAmount: number;
  total: number;
  effectivePax: number;
  totalPaxCount: number;
  leadDays: number;
}

export interface TripRuleContext {
  startDate?: string;
  destinations?: string[];
  nights?: number;
  promoCode?: string;
}

function safeNonNeg(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function normalizePricingRule(raw: any, index = 0): PricingRule {
  const cond = raw?.conditions ?? {};
  return {
    id: String(raw?.id || `rule-${Date.now()}-${index}`),
    name: String(raw?.name || "Untitled Rule").trim(),
    description: raw?.description ? String(raw.description).trim() : "",
    ruleType: (
      ["seasonal", "early_bird", "last_minute", "group_discount", "weekend", "destination", "promo_code"].includes(
        raw?.ruleType
      )
        ? raw.ruleType
        : "seasonal"
    ) as PricingRuleType,
    action: (
      ["discount_percent", "markup_percent", "discount_flat", "markup_flat"].includes(raw?.action)
        ? raw.action
        : "discount_percent"
    ) as PricingRuleAction,
    value: safeNonNeg(raw?.value, 0),
    priority: Number.isFinite(Number(raw?.priority)) ? Number(raw.priority) : (index + 1) * 10,
    isActive: typeof raw?.isActive === "boolean" ? raw.isActive : true,
    conditions: {
      destinations: Array.isArray(cond?.destinations)
        ? cond.destinations.map((d: unknown) => String(d ?? "").trim()).filter(Boolean)
        : [],
      minPax: cond?.minPax !== undefined && cond?.minPax !== "" ? safeNonNeg(cond.minPax, 0) : undefined,
      maxPax: cond?.maxPax !== undefined && cond?.maxPax !== "" ? safeNonNeg(cond.maxPax, 0) : undefined,
      minNights: cond?.minNights !== undefined && cond?.minNights !== "" ? safeNonNeg(cond.minNights, 0) : undefined,
      maxNights: cond?.maxNights !== undefined && cond?.maxNights !== "" ? safeNonNeg(cond.maxNights, 0) : undefined,
      minLeadDays: cond?.minLeadDays !== undefined && cond?.minLeadDays !== "" ? safeNonNeg(cond.minLeadDays, 0) : undefined,
      maxLeadDays: cond?.maxLeadDays !== undefined && cond?.maxLeadDays !== "" ? safeNonNeg(cond.maxLeadDays, 0) : undefined,
      startDate: cond?.startDate ? String(cond.startDate) : undefined,
      endDate: cond?.endDate ? String(cond.endDate) : undefined,
      promoCode: cond?.promoCode ? String(cond.promoCode).trim().toUpperCase() : undefined,
    },
  };
}

export function normalizePricingConfig(raw?: Partial<PricingConfig> | null): PricingConfig {
  const rawRules = Array.isArray(raw?.rules) ? raw.rules : DEFAULT_PRICING_RULES;
  return {
    defaultBasePerNight: safeNonNeg(raw?.defaultBasePerNight, DEFAULT_PRICING_CONFIG.defaultBasePerNight),
    adultMultiplier: safeNonNeg(raw?.adultMultiplier, DEFAULT_PRICING_CONFIG.adultMultiplier),
    childMultiplier: safeNonNeg(raw?.childMultiplier, DEFAULT_PRICING_CONFIG.childMultiplier),
    seniorMultiplier: safeNonNeg(raw?.seniorMultiplier, DEFAULT_PRICING_CONFIG.seniorMultiplier),
    infantMultiplier: safeNonNeg(raw?.infantMultiplier, DEFAULT_PRICING_CONFIG.infantMultiplier),
    hotelMarkupPercent: safeNonNeg(raw?.hotelMarkupPercent, DEFAULT_PRICING_CONFIG.hotelMarkupPercent),
    activityMarkupPercent: safeNonNeg(raw?.activityMarkupPercent, DEFAULT_PRICING_CONFIG.activityMarkupPercent),
    transferMarkupPercent: safeNonNeg(raw?.transferMarkupPercent, DEFAULT_PRICING_CONFIG.transferMarkupPercent),
    taxPercent: safeNonNeg(raw?.taxPercent, DEFAULT_PRICING_CONFIG.taxPercent),
    minPriceFloor: safeNonNeg(raw?.minPriceFloor, 0),
    maxPriceCeiling: safeNonNeg(raw?.maxPriceCeiling, 0),
    rules: rawRules.map((r, i) => normalizePricingRule(r, i)),
  };
}

function getLeadDays(startDate?: string): number {
  if (!startDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 0;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((start.getTime() - now.getTime()) / 86400000));
}

function isWeekendDate(startDate?: string): boolean {
  if (!startDate) return false;
  const dt = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return false;
  const dow = dt.getDay(); // 0=Sun, 5=Fri, 6=Sat
  return dow === 0 || dow === 5 || dow === 6;
}

function ruleMatches(
  rule: PricingRule,
  totalPax: number,
  nights: number,
  leadDays: number,
  startDate: string,
  destinations: string[],
  promoCode: string
): boolean {
  if (!rule?.isActive || (Number(rule?.value) || 0) <= 0) return false;
  const c = rule.conditions ?? {};

  // Promo code rule strictly requires matching code
  if (rule.ruleType === "promo_code" || c.promoCode) {
    const required = (c.promoCode ?? "").trim().toUpperCase();
    if (!required || promoCode !== required) return false;
  }

  // Weekend rule
  if (rule.ruleType === "weekend" && !isWeekendDate(startDate)) return false;

  // Destination filter
  if (Array.isArray(c.destinations) && c.destinations.length > 0) {
    const target = destinations.map((d) => d.trim().toLowerCase());
    const matched = c.destinations.some((ruleDest) => {
      const rd = ruleDest.trim().toLowerCase();
      return target.some((td) => td.includes(rd) || rd.includes(td));
    });
    if (!matched) return false;
  }

  // Seasonal / date window
  if (c.startDate && (!startDate || startDate < c.startDate)) return false;
  if (c.endDate && (!startDate || startDate > c.endDate)) return false;

  // Lead-time conditions
  if (c.minLeadDays !== undefined && leadDays < c.minLeadDays) return false;
  if (c.maxLeadDays !== undefined && leadDays > c.maxLeadDays) return false;

  // Group size conditions
  if (c.minPax !== undefined && totalPax < c.minPax) return false;
  if (c.maxPax !== undefined && totalPax > c.maxPax) return false;

  // Nights conditions
  if (c.minNights !== undefined && nights < c.minNights) return false;
  if (c.maxNights !== undefined && nights > c.maxNights) return false;

  return true;
}

export function calculateTripPrice(
  days: {
    hotels?: { priceBase?: number }[];
    activities?: { priceBase?: number }[];
    transfers?: { priceBase?: number }[];
  }[],
  pax: { adults?: number; children?: number; infants?: number; seniorCitizens?: number },
  configInput?: Partial<PricingConfig> | null,
  ctx?: TripRuleContext
): TripPriceBreakdown {
  const cfg = normalizePricingConfig(configInput);
  const adults = Math.max(0, Number(pax?.adults) || 0);
  const children = Math.max(0, Number(pax?.children) || 0);
  const infants = Math.max(0, Number(pax?.infants) || 0);
  const seniors = Math.max(0, Number(pax?.seniorCitizens) || 0);
  const totalPaxCount = adults + children + infants + seniors;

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

  const markupAmount = Math.round(
    (hotelsRaw * cfg.hotelMarkupPercent) / 100 +
      (activitiesRaw * cfg.activityMarkupPercent) / 100 +
      (transfersRaw * cfg.transferMarkupPercent) / 100
  );

  const baseSubtotal = Math.round(hotelsRaw + activitiesRaw + transfersRaw + baseFallback + markupAmount);
  const leadDays = getLeadDays(ctx?.startDate);
  const startDate = ctx?.startDate ?? "";
  const destinations = Array.isArray(ctx?.destinations) ? ctx.destinations : [];
  const nights = ctx?.nights ?? Math.max(1, safeDays.length);
  const promoCode = (ctx?.promoCode ?? "").trim().toUpperCase();

  // Evaluate active conditional rules in ascending priority order
  const appliedRules: AppliedPricingRule[] = [];
  let running = baseSubtotal;

  if (baseSubtotal > 0) {
    const sortedRules = [...(cfg.rules ?? [])].sort(
      (a, b) => (Number(a?.priority) || 999) - (Number(b?.priority) || 999)
    );
    for (const rule of sortedRules) {
      if (!ruleMatches(rule, totalPaxCount, nights, leadDays, startDate, destinations, promoCode)) {
        continue;
      }
      let delta = 0;
      if (rule.action === "discount_percent") delta = -Math.round((running * rule.value) / 100);
      else if (rule.action === "markup_percent") delta = Math.round((running * rule.value) / 100);
      else if (rule.action === "discount_flat") delta = -Math.round(rule.value);
      else if (rule.action === "markup_flat") delta = Math.round(rule.value);

      if (delta !== 0) {
        running = Math.max(0, running + delta);
        appliedRules.push({
          id: rule.id,
          name: rule.name,
          ruleType: rule.ruleType,
          action: rule.action,
          value: rule.value,
          deltaAmount: delta,
        });
      }
    }
  }

  const rulesDelta = running - baseSubtotal;

  // Guardrails: Floor & Ceiling protection
  let guardrailApplied: "floor" | "ceiling" | null = null;
  if (running > 0) {
    if (cfg.minPriceFloor > 0 && running < cfg.minPriceFloor) {
      running = cfg.minPriceFloor;
      guardrailApplied = "floor";
    } else if (cfg.maxPriceCeiling > 0 && running > cfg.maxPriceCeiling) {
      running = cfg.maxPriceCeiling;
      guardrailApplied = "ceiling";
    }
  }

  const subtotal = Math.round(running);
  const taxAmount = Math.round((subtotal * cfg.taxPercent) / 100);
  const total = subtotal + taxAmount;

  return {
    hotelsRaw: Math.round(hotelsRaw),
    activitiesRaw: Math.round(activitiesRaw),
    transfersRaw: Math.round(transfersRaw),
    baseFallback: Math.round(baseFallback),
    markupAmount,
    baseSubtotal,
    appliedRules,
    rulesDelta,
    guardrailApplied,
    subtotal,
    taxAmount,
    total,
    effectivePax,
    totalPaxCount,
    leadDays,
  };
}
