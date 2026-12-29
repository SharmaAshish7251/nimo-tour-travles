"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGear,
  faCalculator,
  faClockRotateLeft,
  faRotate,
  faFloppyDisk,
  faPlug,
} from "@fortawesome/free-solid-svg-icons";
import type { PricingConfig } from "@/lib/pricing";
import type { CurrencyCode } from "@/lib/utils";
import { PricingEnginePanel } from "./PricingEnginePanel";
import { AuditLogPanel } from "./AuditLogPanel";
import { IntegrationsSettingsTab } from "./IntegrationsSettingsTab";

type SettingsSubTab = "brand" | "pricing" | "integrations" | "system";

export interface BrandSettingsState {
  brandName: string;
  baseCurrency: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  siteUrl: string;
  gstNumber: string;
  invoiceFooter: string;
}

interface Props {
  brandSettings: BrandSettingsState;
  setBrandSettings: (next: BrandSettingsState) => void;
  settingsDirty: boolean;
  setSettingsDirty: (dirty: boolean) => void;
  pricingConfig: PricingConfig;
  setPricingConfig: (next: PricingConfig) => void;
  currency: CurrencyCode;
  savingSettings: boolean;
  onSave: (e: React.FormEvent) => void;
  onRefreshCache: () => void;
  showToast: (msg: string, type?: "success" | "error") => void;
  onOpenInstagram?: () => void;
  requestedTab?: SettingsSubTab | null;
  onRequestedTabHandled?: () => void;
}

const VALID_TABS = new Set<SettingsSubTab>(["brand", "pricing", "integrations", "system"]);

export function SettingsPanel({
  brandSettings,
  setBrandSettings,
  settingsDirty,
  setSettingsDirty,
  pricingConfig,
  setPricingConfig,
  currency,
  savingSettings,
  onSave,
  onRefreshCache,
  showToast,
  onOpenInstagram,
  requestedTab,
  onRequestedTabHandled,
}: Props) {
  const [subTab, setSubTabState] = useState<SettingsSubTab>("brand");

  const setSubTab = (next: SettingsSubTab) => {
    setSubTabState(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("nimo_settings_tab", next);
        const url = new URL(window.location.href);
        url.searchParams.set("settings", next);
        window.history.replaceState({}, "", url.toString());
      } catch {}
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("settings") as SettingsSubTab | null;
      const saved = (fromUrl || window.localStorage.getItem("nimo_settings_tab")) as SettingsSubTab | null;
      if (saved && VALID_TABS.has(saved)) setSubTabState(saved);
    } catch {}
  }, []);

  useEffect(() => {
    if (requestedTab && VALID_TABS.has(requestedTab)) {
      setSubTab(requestedTab);
      onRequestedTabHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedTab]);

  const tabs: { id: SettingsSubTab; label: string; icon: any }[] = [
    { id: "brand", label: "Brand & Contact", icon: faGear },
    { id: "pricing", label: "Dynamic Pricing", icon: faCalculator },
    { id: "integrations", label: "Integrations & SMTP", icon: faPlug },
    { id: "system", label: "Cache & Activity Log", icon: faClockRotateLeft },
  ];

  return (
    <form onSubmit={onSave} className="max-w-5xl space-y-5">
      {/* Header + Save */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Platform Settings &amp; Dynamic Pricing</h1>
          <p className="text-xs text-muted">
            Changes save straight to MongoDB Atlas and update Trip Planner estimates live.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {settingsDirty && (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
              Unsaved changes
            </span>
          )}
          <button type="submit" disabled={savingSettings} className={`btn-primary min-h-[38px] text-xs ${subTab === "integrations" || subTab === "system" ? "hidden" : ""}`}>
            <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
            {savingSettings ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Horizontal Sub-Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-[#eceef4] bg-white p-1.5 shadow-sm">
        {tabs.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:flex-initial ${
                active
                  ? "bg-primary text-white shadow-pill"
                  : "text-navy hover:bg-peach/60 hover:text-primary"
              }`}
            >
              <FontAwesomeIcon icon={t.icon} className="h-3.5 w-3.5" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: BRAND, CONTACT & BILLING */}
      {subTab === "brand" && (
        <div className="card-vt space-y-4 p-6">
          <h2 className="text-base font-bold text-navy">Brand, Contact &amp; Billing Details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-brand" className="mb-1 block text-xs font-bold text-navy">Brand Name</label>
              <input
                id="set-brand"
                value={brandSettings.brandName}
                onChange={(e) => { setBrandSettings({ ...brandSettings, brandName: e.target.value }); setSettingsDirty(true); }}
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="set-currency" className="mb-1 block text-xs font-bold text-navy">Base Currency</label>
              <select
                id="set-currency"
                value={brandSettings.baseCurrency}
                onChange={(e) => { setBrandSettings({ ...brandSettings, baseCurrency: e.target.value }); setSettingsDirty(true); }}
                className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="AED">AED</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-email" className="mb-1 block text-xs font-bold text-navy">Support Email</label>
              <input
                id="set-email"
                value={brandSettings.contactEmail}
                onChange={(e) => { setBrandSettings({ ...brandSettings, contactEmail: e.target.value }); setSettingsDirty(true); }}
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="set-phone" className="mb-1 block text-xs font-bold text-navy">Support Phone</label>
              <input
                id="set-phone"
                value={brandSettings.contactPhone}
                onChange={(e) => { setBrandSettings({ ...brandSettings, contactPhone: e.target.value }); setSettingsDirty(true); }}
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="set-whatsapp" className="mb-1 block text-xs font-bold text-navy">WhatsApp Number</label>
              <input
                id="set-whatsapp"
                placeholder="+91 98765 43210"
                value={brandSettings.whatsappNumber}
                onChange={(e) => { setBrandSettings({ ...brandSettings, whatsappNumber: e.target.value }); setSettingsDirty(true); }}
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="set-siteurl" className="mb-1 block text-xs font-bold text-navy">Canonical Site URL</label>
              <input
                id="set-siteurl"
                placeholder="https://nimotravels.com"
                value={brandSettings.siteUrl}
                onChange={(e) => { setBrandSettings({ ...brandSettings, siteUrl: e.target.value }); setSettingsDirty(true); }}
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="set-gst" className="mb-1 block text-xs font-bold text-navy">GST / Tax ID (for Vouchers)</label>
              <input
                id="set-gst"
                placeholder="07AAAAA0000A1Z5"
                value={brandSettings.gstNumber}
                onChange={(e) => { setBrandSettings({ ...brandSettings, gstNumber: e.target.value }); setSettingsDirty(true); }}
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="set-invfooter" className="mb-1 block text-xs font-bold text-navy">Voucher / Invoice Footer Note</label>
              <input
                id="set-invfooter"
                placeholder="Subject to New Delhi jurisdiction."
                value={brandSettings.invoiceFooter}
                onChange={(e) => { setBrandSettings({ ...brandSettings, invoiceFooter: e.target.value }); setSettingsDirty(true); }}
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BASE MARKUPS & DYNAMIC PRICING ENGINE */}
      {subTab === "pricing" && (
        <div className="space-y-5">
          {/* Base Markups & Weighted Pax Multipliers */}
          <div className="card-vt space-y-5 p-6">
            <div>
              <h2 className="text-base font-bold text-navy">Base Markups, Tax &amp; Pax Weights</h2>
              <p className="text-xs text-muted">Applied before conditional rules and guardrails.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="pr-base" className="mb-1 block text-xs font-bold text-navy">Default Base / Day (INR)</label>
                <input
                  id="pr-base"
                  type="number"
                  min={0}
                  step={1}
                  value={Math.round(pricingConfig.defaultBasePerNight)}
                  onChange={(e) => { setPricingConfig({ ...pricingConfig, defaultBasePerNight: Math.max(0, Math.round(Number(e.target.value) || 0)) }); setSettingsDirty(true); }}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
                <p className="mt-0.5 text-[10px] text-muted">0 = show ₹0 until items are added</p>
              </div>
              <div>
                <label htmlFor="pr-tax" className="mb-1 block text-xs font-bold text-navy">Tax / GST (%)</label>
                <input
                  id="pr-tax"
                  type="number"
                  min={0}
                  max={50}
                  step={1}
                  value={Math.round(pricingConfig.taxPercent)}
                  onChange={(e) => { setPricingConfig({ ...pricingConfig, taxPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) }); setSettingsDirty(true); }}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="pr-hotel-m" className="mb-1 block text-xs font-bold text-navy">Hotel Markup (%)</label>
                <input
                  id="pr-hotel-m"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(pricingConfig.hotelMarkupPercent)}
                  onChange={(e) => { setPricingConfig({ ...pricingConfig, hotelMarkupPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) }); setSettingsDirty(true); }}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="pr-act-m" className="mb-1 block text-xs font-bold text-navy">Activity Markup (%)</label>
                <input
                  id="pr-act-m"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(pricingConfig.activityMarkupPercent)}
                  onChange={(e) => { setPricingConfig({ ...pricingConfig, activityMarkupPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) }); setSettingsDirty(true); }}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="pr-tr-m" className="mb-1 block text-xs font-bold text-navy">Transfer Markup (%)</label>
                <input
                  id="pr-tr-m"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(pricingConfig.transferMarkupPercent)}
                  onChange={(e) => { setPricingConfig({ ...pricingConfig, transferMarkupPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) }); setSettingsDirty(true); }}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="border-t border-[#f0f2f7] pt-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">
                Activity Pax Price Share (Whole Numbers: 100% = Full Price)
              </p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="pr-adult" className="mb-1 block text-xs font-bold text-navy">Adult (%)</label>
                  <input
                    id="pr-adult"
                    type="number"
                    min={0}
                    max={500}
                    step={1}
                    value={Math.round((pricingConfig.adultMultiplier ?? 1) * 100)}
                    onChange={(e) => { setPricingConfig({ ...pricingConfig, adultMultiplier: Math.max(0, Math.round(Number(e.target.value) || 0)) / 100 }); setSettingsDirty(true); }}
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="pr-child" className="mb-1 block text-xs font-bold text-navy">Child (%)</label>
                  <input
                    id="pr-child"
                    type="number"
                    min={0}
                    max={500}
                    step={1}
                    value={Math.round((pricingConfig.childMultiplier ?? 0.5) * 100)}
                    onChange={(e) => { setPricingConfig({ ...pricingConfig, childMultiplier: Math.max(0, Math.round(Number(e.target.value) || 0)) / 100 }); setSettingsDirty(true); }}
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="pr-senior" className="mb-1 block text-xs font-bold text-navy">Senior (%)</label>
                  <input
                    id="pr-senior"
                    type="number"
                    min={0}
                    max={500}
                    step={1}
                    value={Math.round((pricingConfig.seniorMultiplier ?? 0.85) * 100)}
                    onChange={(e) => { setPricingConfig({ ...pricingConfig, seniorMultiplier: Math.max(0, Math.round(Number(e.target.value) || 0)) / 100 }); setSettingsDirty(true); }}
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="pr-infant" className="mb-1 block text-xs font-bold text-navy">Infant (%)</label>
                  <input
                    id="pr-infant"
                    type="number"
                    min={0}
                    max={500}
                    step={1}
                    value={Math.round((pricingConfig.infantMultiplier ?? 0) * 100)}
                    onChange={(e) => { setPricingConfig({ ...pricingConfig, infantMultiplier: Math.max(0, Math.round(Number(e.target.value) || 0)) / 100 }); setSettingsDirty(true); }}
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>
          </div>

          <PricingEnginePanel
            pricingConfig={pricingConfig}
            setPricingConfig={setPricingConfig}
            currency={currency}
            saving={savingSettings}
            onSave={() => {
              const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
              onSave(fakeEvent);
            }}
          />
        </div>
      )}

      {/* TAB 3: INTEGRATIONS & SMTP */}
      {subTab === "integrations" && (
        <IntegrationsSettingsTab
          showToast={showToast}
          onOpenInstagram={onOpenInstagram}
        />
      )}

      {/* TAB 4: CACHE & ACTIVITY LOG */}
      {subTab === "system" && (
        <div className="space-y-5">
          <div className="card-vt flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h2 className="text-sm font-bold text-navy">ISR &amp; Data Cache</h2>
              <p className="text-xs text-muted">
                Force-refresh cached packages, destinations, blogs, FAQs, pages, and site settings across all routes.
              </p>
            </div>
            <button type="button" onClick={onRefreshCache} className="btn-outline min-h-[38px] text-xs">
              <FontAwesomeIcon icon={faRotate} className="h-3.5 w-3.5" aria-hidden="true" />
              Purge ISR &amp; Tag Cache
            </button>
          </div>
          <AuditLogPanel />
        </div>
      )}
    </form>
  );
}
