"use client";

import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faPenToSquare,
  faTrash,
  faMagnifyingGlass,
  faToggleOn,
  faToggleOff,
  faTag,
  faCalendarDays,
  faUsers,
  faLocationDot,
  faClock,
  faFlask,
  faXmark,
  faShieldHalved,
  faArrowRight,
  faFloppyDisk,
} from "@fortawesome/free-solid-svg-icons";
import {
  calculateTripPrice,
  type PricingConfig,
  type PricingRule,
  type PricingRuleAction,
  type PricingRuleType,
} from "@/lib/pricing";
import { formatPrice, type CurrencyCode } from "@/lib/utils";

const RULE_TYPE_LABELS: Record<PricingRuleType, { label: string; color: string }> = {
  seasonal: { label: "Seasonal", color: "bg-orange-50 text-orange-700 border-orange-200" },
  early_bird: { label: "Early Bird", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  last_minute: { label: "Last Minute", color: "bg-amber-50 text-amber-700 border-amber-200" },
  group_discount: { label: "Group Size", color: "bg-blue-50 text-blue-700 border-blue-200" },
  weekend: { label: "Weekend", color: "bg-purple-50 text-purple-700 border-purple-200" },
  destination: { label: "Destination", color: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  promo_code: { label: "Promo Code", color: "bg-pink-50 text-pink-700 border-pink-200" },
};

function formatRuleAction(action: PricingRuleAction, value: number): { text: string; isDiscount: boolean } {
  const v = Number(value) || 0;
  if (action === "discount_percent") return { text: `-${v}%`, isDiscount: true };
  if (action === "markup_percent") return { text: `+${v}%`, isDiscount: false };
  if (action === "discount_flat") return { text: `-₹${v.toLocaleString("en-IN")}`, isDiscount: true };
  return { text: `+₹${v.toLocaleString("en-IN")}`, isDiscount: false };
}

function createEmptyRule(nextPriority: number): PricingRule {
  return {
    id: `rule-${Date.now()}`,
    name: "",
    description: "",
    ruleType: "seasonal",
    action: "discount_percent",
    value: 10,
    priority: nextPriority,
    isActive: true,
    conditions: { destinations: [] },
  };
}

export function PricingEnginePanel({
  pricingConfig,
  setPricingConfig,
  currency,
  saving,
  onSave,
}: {
  pricingConfig: PricingConfig;
  setPricingConfig: (next: PricingConfig) => void;
  currency: CurrencyCode;
  saving: boolean;
  onSave: () => void;
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">("all");
  const [editingRule, setEditingRule] = useState<PricingRule | null>(null);
  const [destDraft, setDestDraft] = useState("");

  // Live Simulator state
  const [simDest, setSimDest] = useState("Dubai");
  const [simDate, setSimDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 45);
    return d.toISOString().slice(0, 10);
  });
  const [simNights, setSimNights] = useState(4);
  const [simAdults, setSimAdults] = useState(4);
  const [simChildren, setSimChildren] = useState(0);
  const [simHotelCost, setSimHotelCost] = useState(40000);
  const [simActivityCost, setSimActivityCost] = useState(5000);
  const [simTransferCost, setSimTransferCost] = useState(4000);
  const [simPromo, setSimPromo] = useState("NIMO10");

  const rules = useMemo(
    () => (Array.isArray(pricingConfig?.rules) ? pricingConfig.rules : []),
    [pricingConfig?.rules]
  );

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...rules]
      .sort((a, b) => (Number(a?.priority) || 999) - (Number(b?.priority) || 999))
      .filter((r) => {
        const typeOk = typeFilter === "all" || r?.ruleType === typeFilter;
        const statusOk =
          statusFilter === "all" || (statusFilter === "active" ? r?.isActive : !r?.isActive);
        const qOk =
          !q ||
          (r?.name ?? "").toLowerCase().includes(q) ||
          (r?.description ?? "").toLowerCase().includes(q) ||
          (r?.conditions?.promoCode ?? "").toLowerCase().includes(q);
        return typeOk && statusOk && qOk;
      });
  }, [rules, search, typeFilter, statusFilter]);

  const simResult = useMemo(() => {
    const fakeDay = {
      hotels: simHotelCost > 0 ? [{ priceBase: simHotelCost }] : [],
      activities: simActivityCost > 0 ? [{ priceBase: simActivityCost }] : [],
      transfers: simTransferCost > 0 ? [{ priceBase: simTransferCost }] : [],
    };
    return calculateTripPrice(
      [fakeDay],
      { adults: simAdults, children: simChildren, infants: 0, seniorCitizens: 0 },
      pricingConfig,
      {
        startDate: simDate,
        destinations: [simDest],
        nights: simNights,
        promoCode: simPromo,
      }
    );
  }, [simHotelCost, simActivityCost, simTransferCost, simAdults, simChildren, pricingConfig, simDate, simDest, simNights, simPromo]);

  const toggleRule = (id: string) => {
    setPricingConfig({
      ...pricingConfig,
      rules: rules.map((r) => (r.id === id ? { ...r, isActive: !r.isActive } : r)),
    });
  };

  const deleteRule = (id: string) => {
    setPricingConfig({
      ...pricingConfig,
      rules: rules.filter((r) => r.id !== id),
    });
  };

  const openNewRule = () => {
    const maxPrio = rules.reduce((m, r) => Math.max(m, Number(r?.priority) || 0), 0);
    setDestDraft("");
    setEditingRule(createEmptyRule(maxPrio + 10));
  };

  const openEditRule = (rule: PricingRule) => {
    setDestDraft((rule.conditions?.destinations ?? []).join(", "));
    setEditingRule({ ...rule, conditions: { ...(rule.conditions ?? {}) } });
  };

  const saveRuleDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRule || !editingRule.name.trim()) return;
    const finalized: PricingRule = {
      ...editingRule,
      name: editingRule.name.trim(),
      conditions: {
        ...editingRule.conditions,
        destinations: destDraft
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        promoCode: editingRule.conditions?.promoCode
          ? editingRule.conditions.promoCode.trim().toUpperCase()
          : undefined,
      },
    };
    const exists = rules.some((r) => r.id === finalized.id);
    setPricingConfig({
      ...pricingConfig,
      rules: exists
        ? rules.map((r) => (r.id === finalized.id ? finalized : r))
        : [...rules, finalized],
    });
    setEditingRule(null);
  };

  return (
    <div className="space-y-6">
      {/* Priority Cascade Pipeline Strip */}
      <div className="card-vt bg-gradient-to-r from-navy to-navy-soft p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
              Evaluation Priority Cascade
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
              {["1. Base Items", "2. Service Markups", "3. Conditional Rules", "4. Floor / Ceiling Guardrails", "5. Tax (GST %)"].map(
                (step, i, arr) => (
                  <span key={step} className="inline-flex items-center gap-2">
                    <span className="rounded-full bg-white/10 px-3 py-1">{step}</span>
                    {i < arr.length - 1 && (
                      <FontAwesomeIcon icon={faArrowRight} className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                    )}
                  </span>
                )
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="btn-primary min-h-[38px] text-xs"
          >
            <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Saving..." : "Save Engine to Atlas"}
          </button>
        </div>
      </div>

      {/* Rules Manager Card */}
      <div className="card-vt space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-navy">
              Conditional Pricing Rules ({rules.filter((r) => r.isActive).length} active / {rules.length} total)
            </h2>
            <p className="text-xs text-muted">
              Seasonal surges, early-bird &amp; last-minute triggers, group discounts, destination rules, and promo codes
            </p>
          </div>
          <button type="button" onClick={openNewRule} className="btn-primary text-xs">
            <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" />
            Add Pricing Rule
          </button>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rule name or promo code..."
              className="w-full rounded-full border border-[#e3e6ee] bg-[#f8f9fc] py-2 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-white"
            />
          </div>
          <select
            aria-label="Filter by rule type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-full border border-[#e3e6ee] bg-white px-3.5 py-2 text-xs font-semibold text-navy outline-none focus:border-primary"
          >
            <option value="all">All Rule Types</option>
            {Object.entries(RULE_TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <div className="flex rounded-full border border-[#e3e6ee] bg-[#f8f9fc] p-0.5 text-xs font-bold">
            {(["all", "active", "paused"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1 capitalize transition ${
                  statusFilter === st ? "bg-navy text-white" : "text-gray-600 hover:text-navy"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Rules List */}
        <div className="space-y-3">
          {filteredRules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dce0ea] p-8 text-center text-xs text-muted">
              No pricing rules match your filters.
            </div>
          ) : (
            filteredRules.map((rule) => {
              const typeMeta = RULE_TYPE_LABELS[rule.ruleType] ?? RULE_TYPE_LABELS.seasonal;
              const actMeta = formatRuleAction(rule.action, rule.value);
              const c = rule.conditions ?? {};
              return (
                <div
                  key={rule.id}
                  className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition md:flex-row md:items-center ${
                    rule.isActive
                      ? "border-[#e6e8f0] bg-white hover:border-primary/40"
                      : "border-[#eceef4] bg-[#f8f9fc] opacity-70"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-navy px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                        P{rule.priority}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${typeMeta.color}`}>
                        {typeMeta.label}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          actMeta.isDiscount ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {actMeta.text}
                      </span>
                      <p className="text-sm font-bold text-navy">{rule.name}</p>
                    </div>
                    {rule.description && (
                      <p className="mt-1 text-xs text-gray-600">{rule.description}</p>
                    )}
                    {/* Condition Chips */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-semibold text-gray-700">
                      {(c.destinations ?? []).length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-peach/70 px-2.5 py-0.5 text-primary">
                          <FontAwesomeIcon icon={faLocationDot} className="h-2.5 w-2.5" aria-hidden="true" />
                          {c.destinations!.join(", ")}
                        </span>
                      )}
                      {c.minLeadDays !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-indigo-700">
                          <FontAwesomeIcon icon={faClock} className="h-2.5 w-2.5" aria-hidden="true" />
                          ≥ {c.minLeadDays}d lead
                        </span>
                      )}
                      {c.maxLeadDays !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-indigo-700">
                          <FontAwesomeIcon icon={faClock} className="h-2.5 w-2.5" aria-hidden="true" />
                          ≤ {c.maxLeadDays}d lead
                        </span>
                      )}
                      {c.minPax !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f9] px-2.5 py-0.5">
                          <FontAwesomeIcon icon={faUsers} className="h-2.5 w-2.5" aria-hidden="true" />
                          ≥ {c.minPax} pax
                        </span>
                      )}
                      {c.maxPax !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f9] px-2.5 py-0.5">
                          ≤ {c.maxPax} pax
                        </span>
                      )}
                      {c.minNights !== undefined && (
                        <span className="rounded-full bg-[#f1f5f9] px-2.5 py-0.5">
                          ≥ {c.minNights} nights
                        </span>
                      )}
                      {(c.startDate || c.endDate) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-800">
                          <FontAwesomeIcon icon={faCalendarDays} className="h-2.5 w-2.5" aria-hidden="true" />
                          {c.startDate || "Any"} → {c.endDate || "Any"}
                        </span>
                      )}
                      {c.promoCode && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2.5 py-0.5 font-mono text-pink-700">
                          <FontAwesomeIcon icon={faTag} className="h-2.5 w-2.5" aria-hidden="true" />
                          {c.promoCode}
                        </span>
                      )}
                      {rule.ruleType === "weekend" && (
                        <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-purple-700">
                          Fri / Sat / Sun starts
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRule(rule.id)}
                      aria-label={rule.isActive ? "Pause rule" : "Activate rule"}
                      className={`text-2xl transition ${rule.isActive ? "text-emerald-600" : "text-gray-300"}`}
                    >
                      <FontAwesomeIcon icon={rule.isActive ? faToggleOn : faToggleOff} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditRule(rule)}
                      aria-label={`Edit ${rule.name}`}
                      className="rounded-lg border border-[#e3e6ee] p-2 text-xs text-navy hover:border-primary hover:text-primary"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRule(rule.id)}
                      aria-label={`Delete ${rule.name}`}
                      className="rounded-lg border border-[#e3e6ee] p-2 text-xs text-red-500 hover:bg-red-50"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Price Guardrails (Floor & Ceiling) */}
      <div className="card-vt p-6">
        <h3 className="flex items-center gap-2 text-base font-bold text-navy">
          <FontAwesomeIcon icon={faShieldHalved} className="h-4 w-4 text-primary" aria-hidden="true" />
          Price Guardrails (Break-Even Protection)
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          Prevent stacked discounts from dropping below cost, or stacked surcharges from overpricing. Set 0 to disable.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="gr-floor" className="mb-1 block text-xs font-bold text-navy">
              Minimum Price Floor (INR)
            </label>
            <input
              id="gr-floor"
              type="number"
              min={0}
              value={pricingConfig.minPriceFloor}
              onChange={(e) =>
                setPricingConfig({
                  ...pricingConfig,
                  minPriceFloor: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="gr-ceiling" className="mb-1 block text-xs font-bold text-navy">
              Maximum Price Ceiling (INR)
            </label>
            <input
              id="gr-ceiling"
              type="number"
              min={0}
              value={pricingConfig.maxPriceCeiling}
              onChange={(e) =>
                setPricingConfig({
                  ...pricingConfig,
                  maxPriceCeiling: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>

      {/* Live Pricing Simulator */}
      <div className="card-vt overflow-hidden border-primary/30">
        <div className="flex items-center justify-between bg-peach/60 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FontAwesomeIcon icon={faFlask} className="h-4 w-4 text-primary" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-extrabold text-navy">Live Pricing Simulator</h3>
              <p className="text-[11px] text-gray-600">
                Test any trip scenario against your current rules before saving
              </p>
            </div>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-[10px] font-bold text-primary shadow-sm">
            Lead: {simResult.leadDays} days
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            <div>
              <label htmlFor="sim-dest" className="mb-1 block text-[11px] font-bold text-navy">Destination</label>
              <input id="sim-dest" value={simDest} onChange={(e) => setSimDest(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label htmlFor="sim-date" className="mb-1 block text-[11px] font-bold text-navy">Start Date</label>
              <input id="sim-date" type="date" value={simDate} onChange={(e) => setSimDate(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label htmlFor="sim-nights" className="mb-1 block text-[11px] font-bold text-navy">Nights</label>
              <input id="sim-nights" type="number" min={1} value={simNights} onChange={(e) => setSimNights(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label htmlFor="sim-promo" className="mb-1 block text-[11px] font-bold text-navy">Promo Code</label>
              <input id="sim-promo" value={simPromo} onChange={(e) => setSimPromo(e.target.value.toUpperCase())} placeholder="NIMO10" className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 font-mono text-xs uppercase" />
            </div>
            <div>
              <label htmlFor="sim-adults" className="mb-1 block text-[11px] font-bold text-navy">Adults</label>
              <input id="sim-adults" type="number" min={1} value={simAdults} onChange={(e) => setSimAdults(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label htmlFor="sim-children" className="mb-1 block text-[11px] font-bold text-navy">Children</label>
              <input id="sim-children" type="number" min={0} value={simChildren} onChange={(e) => setSimChildren(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label htmlFor="sim-hotel" className="mb-1 block text-[11px] font-bold text-navy">Hotel Base</label>
              <input id="sim-hotel" type="number" min={0} value={simHotelCost} onChange={(e) => setSimHotelCost(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 text-xs" />
            </div>
            <div>
              <label htmlFor="sim-act" className="mb-1 block text-[11px] font-bold text-navy">Activity / Pax</label>
              <input id="sim-act" type="number" min={0} value={simActivityCost} onChange={(e) => setSimActivityCost(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 text-xs" />
            </div>
            <div className="col-span-2 sm:col-span-4">
              <label htmlFor="sim-tr" className="mb-1 block text-[11px] font-bold text-navy">Transfers Base</label>
              <input id="sim-tr" type="number" min={0} value={simTransferCost} onChange={(e) => setSimTransferCost(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-1.5 text-xs" />
            </div>
          </div>

          <div className="rounded-2xl border border-[#eceef4] bg-[#f8f9fc] p-4 text-xs lg:col-span-5">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted">Calculated Output</p>
            <div className="space-y-1.5 text-gray-600">
              <div className="flex justify-between"><span>Base + Markups</span><strong className="text-navy">{formatPrice(simResult.baseSubtotal, currency)}</strong></div>
              {simResult.appliedRules.length === 0 ? (
                <p className="py-1 text-[11px] italic text-muted">No conditional rules matched this scenario.</p>
              ) : (
                simResult.appliedRules.map((ar) => (
                  <div key={ar.id} className="flex justify-between">
                    <span className="truncate pr-2 font-medium text-navy">{ar.name}</span>
                    <span className={ar.deltaAmount < 0 ? "font-bold text-green-700" : "font-bold text-red-600"}>
                      {ar.deltaAmount < 0 ? "-" : "+"}
                      {formatPrice(Math.abs(ar.deltaAmount), currency)}
                    </span>
                  </div>
                ))
              )}
              {simResult.guardrailApplied && (
                <p className="rounded bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800">
                  Guardrail Applied: {simResult.guardrailApplied.toUpperCase()}
                </p>
              )}
              <div className="flex justify-between border-t pt-1.5"><span>Tax ({pricingConfig.taxPercent}%)</span><strong className="text-navy">{formatPrice(simResult.taxAmount, currency)}</strong></div>
              <div className="flex justify-between border-t border-navy/15 pt-2 text-base font-extrabold text-navy">
                <span>Final Total</span>
                <span className="text-primary">{formatPrice(simResult.total, currency)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Slide-Over Rule Editor Drawer */}
      {editingRule && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={() => setEditingRule(null)}>
          <form
            onSubmit={saveRuleDraft}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-navy px-6 py-4 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Pricing Rule</p>
                <h3 className="text-base font-bold">
                  {rules.some((r) => r.id === editingRule.id) ? "Edit Rule & Conditions" : "Create Pricing Rule"}
                </h3>
              </div>
              <button type="button" onClick={() => setEditingRule(null)} aria-label="Close" className="rounded-full p-1 hover:bg-white/10">
                <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6 text-sm">
              <div>
                <label htmlFor="rl-name" className="mb-1 block text-xs font-bold text-navy">Rule Name *</label>
                <input id="rl-name" required value={editingRule.name} onChange={(e) => setEditingRule({ ...editingRule, name: e.target.value })} placeholder="e.g. Summer Early Bird 20%" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label htmlFor="rl-desc" className="mb-1 block text-xs font-bold text-navy">Description</label>
                <input id="rl-desc" value={editingRule.description ?? ""} onChange={(e) => setEditingRule({ ...editingRule, description: e.target.value })} placeholder="Shown to admins & ops team" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rl-type" className="mb-1 block text-xs font-bold text-navy">Rule Type</label>
                  <select id="rl-type" value={editingRule.ruleType} onChange={(e) => setEditingRule({ ...editingRule, ruleType: e.target.value as PricingRuleType })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-sm">
                    {Object.entries(RULE_TYPE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rl-priority" className="mb-1 block text-xs font-bold text-navy">Priority (lower = first)</label>
                  <input id="rl-priority" type="number" min={1} value={editingRule.priority} onChange={(e) => setEditingRule({ ...editingRule, priority: Number(e.target.value) || 10 })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
                </div>
                <div>
                  <label htmlFor="rl-action" className="mb-1 block text-xs font-bold text-navy">Adjustment Action</label>
                  <select id="rl-action" value={editingRule.action} onChange={(e) => setEditingRule({ ...editingRule, action: e.target.value as PricingRuleAction })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-sm">
                    <option value="discount_percent">Discount (%)</option>
                    <option value="markup_percent">Markup / Surcharge (%)</option>
                    <option value="discount_flat">Discount (Flat INR)</option>
                    <option value="markup_flat">Markup / Surcharge (Flat INR)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rl-value" className="mb-1 block text-xs font-bold text-navy">Value</label>
                  <input id="rl-value" type="number" min={0} step={1} required value={Math.round(editingRule.value)} onChange={(e) => setEditingRule({ ...editingRule, value: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
                </div>
              </div>

              <hr className="border-[#f0f2f7]" />
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Conditions (Leave blank for &ldquo;Any&rdquo;)</p>

              <div>
                <label htmlFor="rl-dest" className="mb-1 block text-xs font-bold text-navy">Destinations (comma-separated)</label>
                <input id="rl-dest" value={destDraft} onChange={(e) => setDestDraft(e.target.value)} placeholder="e.g. Dubai, Phuket, Paris" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
              </div>

              <div>
                <label htmlFor="rl-promo" className="mb-1 block text-xs font-bold text-navy">Promo Code (optional)</label>
                <input id="rl-promo" value={editingRule.conditions?.promoCode ?? ""} onChange={(e) => setEditingRule({ ...editingRule, conditions: { ...editingRule.conditions, promoCode: e.target.value.toUpperCase() } })} placeholder="e.g. SUMMER15" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 font-mono text-sm uppercase" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rl-start" className="mb-1 block text-xs font-bold text-navy">Travel Start From</label>
                  <input id="rl-start" type="date" value={editingRule.conditions?.startDate ?? ""} onChange={(e) => setEditingRule({ ...editingRule, conditions: { ...editingRule.conditions, startDate: e.target.value || undefined } })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label htmlFor="rl-end" className="mb-1 block text-xs font-bold text-navy">Travel Start Until</label>
                  <input id="rl-end" type="date" value={editingRule.conditions?.endDate ?? ""} onChange={(e) => setEditingRule({ ...editingRule, conditions: { ...editingRule.conditions, endDate: e.target.value || undefined } })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label htmlFor="rl-min-lead" className="mb-1 block text-xs font-bold text-navy">Min Lead Days</label>
                  <input id="rl-min-lead" type="number" min={0} value={editingRule.conditions?.minLeadDays ?? ""} onChange={(e) => setEditingRule({ ...editingRule, conditions: { ...editingRule.conditions, minLeadDays: e.target.value === "" ? undefined : Number(e.target.value) } })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label htmlFor="rl-max-lead" className="mb-1 block text-xs font-bold text-navy">Max Lead Days</label>
                  <input id="rl-max-lead" type="number" min={0} value={editingRule.conditions?.maxLeadDays ?? ""} onChange={(e) => setEditingRule({ ...editingRule, conditions: { ...editingRule.conditions, maxLeadDays: e.target.value === "" ? undefined : Number(e.target.value) } })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label htmlFor="rl-min-pax" className="mb-1 block text-xs font-bold text-navy">Min Pax</label>
                  <input id="rl-min-pax" type="number" min={0} value={editingRule.conditions?.minPax ?? ""} onChange={(e) => setEditingRule({ ...editingRule, conditions: { ...editingRule.conditions, minPax: e.target.value === "" ? undefined : Number(e.target.value) } })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-xs" />
                </div>
                <div>
                  <label htmlFor="rl-min-nights" className="mb-1 block text-xs font-bold text-navy">Min Nights</label>
                  <input id="rl-min-nights" type="number" min={0} value={editingRule.conditions?.minNights ?? ""} onChange={(e) => setEditingRule({ ...editingRule, conditions: { ...editingRule.conditions, minNights: e.target.value === "" ? undefined : Number(e.target.value) } })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-xs" />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 pt-2 text-xs font-bold text-navy">
                <input
                  type="checkbox"
                  checked={editingRule.isActive}
                  onChange={(e) => setEditingRule({ ...editingRule, isActive: e.target.checked })}
                  className="h-4 w-4 accent-[#eb662b]"
                />
                Rule Active
              </label>
            </div>

            <div className="flex gap-2 border-t bg-[#f8f9fc] p-5">
              <button type="submit" className="btn-primary flex-1 text-xs">
                Apply Rule (Click Save Engine to persist)
              </button>
              <button type="button" onClick={() => setEditingRule(null)} className="btn-outline text-xs">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
