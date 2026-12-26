"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { haversineKm, resolveCityCoords } from "@/lib/geo";
import {
  calculateTripPrice,
  DEFAULT_PRICING_CONFIG,
  normalizePricingConfig,
  type PricingConfig,
} from "@/lib/pricing";

const TripMap = dynamic(() => import("@/components/TripMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[380px] items-center justify-center bg-[#e8f1fb] text-sm font-semibold text-navy">
      Loading interactive map...
    </div>
  ),
});

const QUICK_CITIES = ["Dubai", "Abu Dhabi", "Phuket", "Krabi", "Paris", "Singapore", "Turkey", "Norway", "London"];
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faPlus,
  faMinus,
  faTrash,
  faBuilding,
  faCompass,
  faCar,
  faShareNodes,
  faCopy,
  faCheck,
  faChevronDown,
  faChevronUp,
  faPaperPlane,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { Price } from "@/components/Price";
import { useApp } from "@/components/AppProvider";

interface Stop {
  cityName: string;
  nights: number;
}

interface DayPlan {
  dayNumber: number;
  cityName: string;
  hotels: { name: string; priceBase: number; image?: string }[];
  activities: { name: string; priceBase: number; image?: string }[];
  transfers: { title: string; priceBase: number }[];
  expanded: boolean;
}

function getLocalDateStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDaysStr(baseDate: string, days: number): string {
  const [y, m, d] = (baseDate || getLocalDateStr()).split("-").map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, (d || 1) + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function PlanTripClient({
  catalog,
}: {
  catalog: { hotels: any[]; activities: any[]; transfers: any[]; destinations: any[] };
}) {
  const router = useRouter();
  const { user, showToast } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Setup — dynamically initialized to user's current local day (no back-date booking)
  const [today, setToday] = useState<string>("");
  const [tripName, setTripName] = useState("My Adventures Trip 01");
  const [description, setDescription] = useState("Custom multi-city holiday curated with NIMO-Travels.");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pax, setPax] = useState({ adults: 2, children: 0, infants: 0, seniorCitizens: 0 });

  useEffect(() => {
    const currentDay = getLocalDateStr(0);
    setToday(currentDay);
    setStartDate((prev) => (!prev || prev < currentDay ? currentDay : prev));
    setEndDate((prev) => (!prev || prev < currentDay ? getLocalDateStr(5) : prev));
  }, []);

  const handleStartDateChange = (val: string) => {
    const minDay = today || getLocalDateStr(0);
    if (!val) return;
    if (val < minDay) {
      showToast("Back-date booking is not allowed. Picked today instead.", "error");
      setStartDate(minDay);
      if (endDate && endDate < minDay) setEndDate(addDaysStr(minDay, 5));
      return;
    }
    setStartDate(val);
    if (!endDate || endDate < val) {
      setEndDate(addDaysStr(val, 5));
    }
  };

  const handleEndDateChange = (val: string) => {
    const minEnd = startDate || today || getLocalDateStr(0);
    if (!val) return;
    if (val < minEnd) {
      showToast("End date cannot be earlier than start date.", "error");
      setEndDate(minEnd);
      return;
    }
    setEndDate(val);
  };

  // Step 2: Stops (matches Figma Add location)
  const [stops, setStops] = useState<Stop[]>([
    { cityName: "Dubai", nights: 3 },
    { cityName: "Abu Dhabi", nights: 2 },
  ]);
  const [newCity, setNewCity] = useState("");
  const [focusedStopIdx, setFocusedStopIdx] = useState<number | null>(null);
  const [mobileView, setMobileView] = useState<"form" | "map">("form");

  const totalDistanceKm = useMemo(() => {
    if (stops.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < stops.length; i++) {
      total += haversineKm(resolveCityCoords(stops[i - 1], i - 1), resolveCityCoords(stops[i], i));
    }
    return total;
  }, [stops]);

  // Step 3: Trip Overview (matches Figma Trip Overview 3401:2650)
  const [days, setDays] = useState<DayPlan[]>([]);
  const [isPublic, setIsPublic] = useState(false);
  const [picker, setPicker] = useState<{ dayIdx: number; type: "hotel" | "activity" | "transfer" } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");

  // Load live admin-configured pricing rules from MongoDB
  useEffect(() => {
    let active = true;
    fetch("/api/settings/pricing")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.pricingConfig) {
          setPricingConfig(normalizePricingConfig(data.pricingConfig));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const buildDays = () => {
    const built: DayPlan[] = [];
    let num = 1;
    stops.forEach((s) => {
      for (let i = 0; i < Math.max(1, s.nights); i++) {
        built.push({
          dayNumber: num++,
          cityName: s.cityName,
          hotels: [],
          activities: [],
          transfers: [],
          expanded: true,
        });
      }
    });
    setDays(built);
    setStep(3);
  };

  const addStop = () => {
    if (!newCity.trim()) return;
    setStops((s) => [...s, { cityName: newCity.trim(), nights: 2 }]);
    setNewCity("");
  };

  const updatePax = (key: keyof typeof pax, delta: number) => {
    setPax((p) => ({
      ...p,
      [key]: Math.max(key === "adults" ? 1 : 0, p[key] + delta),
    }));
  };

  const priceBreakdown = useMemo(
    () =>
      calculateTripPrice(days, pax, pricingConfig, {
        startDate,
        destinations: stops.map((s) => s.cityName),
        nights: Math.max(1, days.length),
        promoCode: appliedPromo,
      }),
    [days, pax, pricingConfig, startDate, stops, appliedPromo]
  );
  const estimatedTotal = priceBreakdown.total;

  const handleSubmitQuote = async () => {
    const minDay = today || getLocalDateStr(0);
    if (startDate && startDate < minDay) {
      showToast("Back-date booking is not allowed. Please select today or a future date.", "error");
      setStep(1);
      return;
    }
    if (endDate && startDate && endDate < startDate) {
      showToast("End date cannot be before start date.", "error");
      setStep(1);
      return;
    }
    setSubmitting(true);
    try {
      const tripRes = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tripName,
          description,
          startDate,
          endDate,
          totalDays: days.length,
          pax,
          stops,
          days,
          isPublic,
          status: "submitted",
          estimatedTotalBase: estimatedTotal,
        }),
      });
      const tripData = await tripRes.json();

      const enqRes = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "custom_trip",
          customerName: user?.name || "Ajay Khanna",
          customerEmail: user?.email || "ajay@example.com",
          title: tripName,
          subtitle: stops.map((s) => `${s.nights}N ${s.cityName}`).join(", "),
          routeSummary: stops.map((s) => s.cityName).join(" → "),
          startDate,
          endDate,
          nights: Math.max(1, days.length - 1),
          days: days.length,
          pax,
          quotedPriceBase: estimatedTotal,
          message: description,
          customTripId: tripData?.trip?._id,
          itineraryDays: days,
        }),
      });
      const enqData = await enqRes.json();
      if (enqRes.ok) {
        showToast(`Submitted for quote! Ref: ${enqData.enquiry?.referenceCode}`);
        router.push("/account/enquiries");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-[#f8f9fc]">
      {/* Stepper Bar */}
      <div className="border-b border-[#eceef4] bg-white">
        <div className="container-vt flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <p className="text-xs text-muted">Home &gt; Plan Your Trip</p>
            <h1 className="text-xl font-extrabold text-navy">{tripName}</h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold">
            {[
              { n: 1, label: "1. Setup" },
              { n: 2, label: "2. Add Locations" },
              { n: 3, label: "3. Trip Overview" },
            ].map((s) => (
              <button
                key={s.n}
                onClick={() => (s.n === 3 && days.length === 0 ? buildDays() : setStep(s.n as 1 | 2 | 3))}
                className={`rounded-full px-4 py-1.5 transition ${
                  step === s.n
                    ? "bg-primary text-white shadow-pill"
                    : "bg-[#f1f3f8] text-gray-600 hover:text-navy"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* STEP 1 & 2: Split-Screen Setup + Interactive Route Map (exact Figma 3401:982) */}
      {(step === 1 || step === 2) && (
        <div>
          {/* Mobile Form/Map Toggle */}
          <div className="flex gap-2 border-b border-[#eceef4] bg-white px-4 py-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView("form")}
              className={`flex-1 rounded-full py-2 text-xs font-bold ${mobileView === "form" ? "bg-navy text-white" : "bg-[#f3f5fa] text-navy"}`}
            >
              Details &amp; Stops
            </button>
            <button
              type="button"
              onClick={() => setMobileView("map")}
              className={`flex-1 rounded-full py-2 text-xs font-bold ${mobileView === "map" ? "bg-navy text-white" : "bg-[#f3f5fa] text-navy"}`}
            >
              Route Map
            </button>
          </div>

          <div className="grid min-h-[72vh] grid-cols-1 lg:grid-cols-12">
            {/* Left Form Panel */}
            <div className={`${mobileView === "map" ? "hidden lg:flex" : "flex"} flex-col justify-between border-r border-[#eceef4] bg-white p-6 sm:p-10 lg:col-span-4`}>
            {step === 1 ? (
              <div className="space-y-5">
                <h2 className="text-2xl font-extrabold text-navy">Plan Your Trip</h2>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy">Trip Name</label>
                  <input
                    value={tripName}
                    onChange={(e) => setTripName(e.target.value)}
                    className="w-full border-b border-[#e2e5ef] py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy">Trip Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full border-b border-[#e2e5ef] py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="trip-start-date" className="mb-1 block text-xs font-bold text-navy">
                      Trip Start Date
                    </label>
                    <input
                      id="trip-start-date"
                      type="date"
                      min={today || undefined}
                      value={startDate}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className="w-full border-b border-[#e2e5ef] py-2 text-sm outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label htmlFor="trip-end-date" className="mb-1 block text-xs font-bold text-navy">
                      Trip End Date
                    </label>
                    <input
                      id="trip-end-date"
                      type="date"
                      min={startDate || today || undefined}
                      value={endDate}
                      onChange={(e) => handleEndDateChange(e.target.value)}
                      className="w-full border-b border-[#e2e5ef] py-2 text-sm outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-3 text-xs font-bold text-navy">Pax</p>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { key: "adults", label: "Adults (12+ yrs)" },
                      { key: "children", label: "Child" },
                      { key: "infants", label: "Infant" },
                      { key: "seniorCitizens", label: "Senior Citizen" },
                    ].map((row) => (
                      <div key={row.key} className="rounded-xl border border-[#eceef4] p-3">
                        <p className="text-[11px] font-medium text-muted">{row.label}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => updatePax(row.key as keyof typeof pax, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e3e6ee] hover:border-primary"
                          >
                            <FontAwesomeIcon icon={faMinus} className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="text-sm font-bold text-navy">
                            {String(pax[row.key as keyof typeof pax]).padStart(2, "0")}
                          </span>
                          <button
                            type="button"
                            onClick={() => updatePax(row.key as keyof typeof pax, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e3e6ee] hover:border-primary"
                          >
                            <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <h2 className="text-2xl font-extrabold text-navy">Add Locations</h2>
                <p className="text-xs text-muted">Build your multi-city route and choose nights per stop.</p>

                <div className="flex gap-2">
                  <input
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addStop()}
                    placeholder="Add city (e.g. Phuket, Paris)"
                    className="flex-1 rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                  />
                  <button onClick={addStop} aria-label="Add city" className="btn-primary px-4">
                    <FontAwesomeIcon icon={faPlus} className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => {
                        setStops((s) => [...s, { cityName: city, nights: 2 }]);
                        setFocusedStopIdx(stops.length);
                      }}
                      className="rounded-full border border-[#e3e6ee] bg-white px-2.5 py-1 text-[11px] font-semibold text-navy transition hover:border-primary hover:bg-peach hover:text-primary"
                    >
                      + {city}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {stops.map((stop, idx) => (
                    <div
                      key={idx}
                      onClick={() => setFocusedStopIdx(idx)}
                      className={`flex cursor-pointer items-center justify-between rounded-2xl border p-3.5 transition ${
                        focusedStopIdx === idx
                          ? "border-primary bg-peach/40"
                          : "border-[#eceef4] bg-[#fafbfe] hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-navy">{stop.cityName}</p>
                          <p className="text-[11px] text-muted">{stop.nights} Nights Stay</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            setStops((arr) =>
                              arr.map((s, i) => (i === idx ? { ...s, nights: Math.max(1, s.nights - 1) } : s))
                            )
                          }
                          className="rounded border px-2 py-0.5 text-xs"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold">{stop.nights}N</span>
                        <button
                          onClick={() =>
                            setStops((arr) =>
                              arr.map((s, i) => (i === idx ? { ...s, nights: s.nights + 1 } : s))
                            )
                          }
                          className="rounded border px-2 py-0.5 text-xs"
                        >
                          +
                        </button>
                        <button
                          onClick={() => setStops((arr) => arr.filter((_, i) => i !== idx))}
                          aria-label={`Remove ${stop.cityName}`}
                          className="ml-1 text-red-500 hover:text-red-700"
                        >
                          <FontAwesomeIcon icon={faTrash} className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-peach to-lavender p-4">
              {step === 2 ? (
                <button onClick={() => setStep(1)} className="text-xs font-bold text-navy hover:text-primary">
                  ← Back
                </button>
              ) : (
                <span className="text-xs text-muted">Step 1 of 3</span>
              )}
              <button
                onClick={() => (step === 1 ? setStep(2) : buildDays())}
                className="btn-primary px-7"
              >
                {step === 1 ? "Next" : "Build Itinerary"}
              </button>
            </div>
          </div>

          {/* Right Live Interactive Leaflet + OpenStreetMap Map */}
          <div className={`${mobileView === "form" ? "hidden lg:block" : "block"} relative min-h-[420px] overflow-hidden bg-[#e8f1fb] lg:col-span-8`}>
            <TripMap stops={stops} focusedIdx={focusedStopIdx} />

            <div className="pointer-events-none absolute bottom-5 left-5 right-5 z-[400] flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 p-4 shadow-card backdrop-blur">
              <div className="flex items-center gap-3">
                <FontAwesomeIcon icon={faLocationDot} className="h-5 w-5 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-navy">
                    Route: {stops.length > 0 ? stops.map((s) => s.cityName).join(" → ") : "Add a stop"}
                  </p>
                  <p className="text-[11px] text-muted">
                    {stops.reduce((a, s) => a + (Number(s.nights) || 1), 0)} Nights
                    {totalDistanceKm > 0 ? ` • ~${totalDistanceKm.toLocaleString("en-IN")} km` : ""} • {pax.adults} Adults
                    {pax.children > 0 ? `, ${pax.children} Children` : ""}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-peach px-3 py-1 text-[11px] font-bold text-primary">
                OpenStreetMap Live
              </span>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* STEP 3: TRIP OVERVIEW (exact Figma 3401:2650) */}
      {step === 3 && (
        <div>
          <div className="section-lavender border-b border-[#e5e2f5] py-6">
            <div className="container-vt flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-navy">{tripName}</h2>
                <p className="mt-1 text-xs text-gray-600">{description}</p>
                <div className="mt-3 flex flex-wrap gap-5 text-xs font-medium text-navy">
                  <span><strong>Dates:</strong> {startDate} to {endDate} ({days.length} Days)</span>
                  <span><strong>Route:</strong> {stops.map((s) => s.cityName).join(" → ")}</span>
                  <span>
                    <strong>Estimate:</strong>{" "}
                    {estimatedTotal > 0 ? (
                      <Price amount={estimatedTotal} className="font-bold text-primary" />
                    ) : (
                      <span className="font-semibold text-muted">₹0 (Add items below)</span>
                    )}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold shadow-sm">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="accent-[#eb662b]"
                  />
                  Public Trip
                </label>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    showToast("Shareable trip link copied!");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd9ef] bg-white px-4 py-2 text-xs font-semibold text-navy hover:text-primary"
                >
                  <FontAwesomeIcon icon={faCopy} className="h-3.5 w-3.5" aria-hidden="true" /> Copy Link
                </button>
                <button
                  onClick={() => showToast("Trip draft saved!")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-xs font-semibold text-white"
                >
                  <FontAwesomeIcon icon={faShareNodes} className="h-3.5 w-3.5" aria-hidden="true" /> Save
                </button>
              </div>
            </div>
          </div>

          <div className="container-vt grid grid-cols-1 gap-8 py-8 lg:grid-cols-12">
            {/* Left Vertical City Timeline + Live Price Breakdown */}
            <aside className="space-y-4 lg:col-span-3">
              <div className="card-vt sticky top-24 space-y-5 p-5">
                <div>
                  <p className="text-sm font-extrabold text-navy">
                    Trip Overview{" "}
                    <span className="ml-1 rounded-full bg-peach px-2.5 py-0.5 text-[11px] text-primary">
                      {days.length} Days Plan
                    </span>
                  </p>
                  <div className="mt-5 space-y-5 border-l-2 border-dashed border-primary/40 pl-4">
                    {stops.map((s, idx) => (
                      <div key={idx} className="relative">
                        <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full bg-primary ring-4 ring-white" />
                        <p className="text-sm font-bold text-navy">{s.cityName}</p>
                        <p className="text-[11px] text-muted">{s.nights} Nights Stay</p>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => setStep(2)}
                    className="btn-primary mt-5 w-full py-2.5 text-xs"
                  >
                    + Add Location
                  </button>
                </div>

                {/* Live Dynamic Price Breakdown (driven by Admin Settings) */}
                <div className="rounded-2xl border border-[#eceef4] bg-[#f8f9fc] p-4 text-xs">
                  <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wide text-navy">
                    Price Breakdown
                  </p>
                  <div className="space-y-1.5 text-gray-600">
                    <div className="flex justify-between">
                      <span>Hotels</span>
                      <Price amount={priceBreakdown.hotelsRaw} className="font-semibold text-navy" />
                    </div>
                    <div className="flex justify-between">
                      <span>Activities ({priceBreakdown.totalPaxCount} pax)</span>
                      <Price amount={priceBreakdown.activitiesRaw} className="font-semibold text-navy" />
                    </div>
                    <div className="flex justify-between">
                      <span>Transfers</span>
                      <Price amount={priceBreakdown.transfersRaw} className="font-semibold text-navy" />
                    </div>
                    {priceBreakdown.baseFallback > 0 && (
                      <div className="flex justify-between">
                        <span>Base Days Est.</span>
                        <Price amount={priceBreakdown.baseFallback} className="font-semibold text-navy" />
                      </div>
                    )}
                    {priceBreakdown.markupAmount > 0 && (
                      <div className="flex justify-between">
                        <span>Service &amp; Markup</span>
                        <Price amount={priceBreakdown.markupAmount} className="font-semibold text-navy" />
                      </div>
                    )}
                    {priceBreakdown.appliedRules.map((ar) => (
                      <div key={ar.id} className="flex justify-between text-[11px]">
                        <span className="truncate pr-2 font-medium text-navy">{ar.name}</span>
                        <span className={ar.deltaAmount < 0 ? "font-bold text-green-700" : "font-bold text-red-600"}>
                          {ar.deltaAmount < 0 ? "-" : "+"}
                          <Price amount={Math.abs(ar.deltaAmount)} />
                        </span>
                      </div>
                    ))}
                    {priceBreakdown.guardrailApplied && (
                      <p className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Price {priceBreakdown.guardrailApplied} protection applied
                      </p>
                    )}
                    <div className="flex justify-between">
                      <span>Taxes ({pricingConfig.taxPercent}%)</span>
                      <Price amount={priceBreakdown.taxAmount} className="font-semibold text-navy" />
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-[#e3e6ee] pt-2 text-sm font-extrabold text-navy">
                      <span>Total</span>
                      <Price amount={priceBreakdown.total} className="text-primary" />
                    </div>
                  </div>

                  {/* Promo Code Input */}
                  <div className="mt-3 border-t border-[#e3e6ee] pt-3">
                    <label htmlFor="trip-promo-code" className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-muted">
                      Promo Code (e.g. NIMO10)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="trip-promo-code"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        placeholder="Enter code"
                        className="min-w-0 flex-1 rounded-lg border border-[#dce0ea] bg-white px-2.5 py-1.5 font-mono text-xs uppercase outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(promoCode.trim().toUpperCase());
                          showToast(promoCode.trim() ? `Promo "${promoCode.trim().toUpperCase()}" applied!` : "Promo cleared");
                        }}
                        className="rounded-lg bg-navy px-3 py-1.5 text-[11px] font-bold text-white hover:bg-primary"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right Day-by-Day Accordions */}
            <div className="space-y-4 lg:col-span-9">
              {days.map((day, idx) => (
                <div key={day.dayNumber} className="card-vt overflow-hidden">
                  <button
                    onClick={() =>
                      setDays((arr) =>
                        arr.map((d, i) => (i === idx ? { ...d, expanded: !d.expanded } : d))
                      )
                    }
                    className="flex w-full items-center justify-between bg-lavender/70 px-5 py-3.5 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-white px-3 py-1 text-xs font-bold text-navy shadow-sm">
                        Day {day.dayNumber}
                      </span>
                      <span className="text-sm font-bold text-navy">{day.cityName}</span>
                    </div>
                    {day.expanded ? <FontAwesomeIcon icon={faChevronUp} className="h-4 w-4 text-navy" aria-hidden="true" /> : <FontAwesomeIcon icon={faChevronDown} className="h-4 w-4 text-navy" aria-hidden="true" />}
                  </button>

                  {day.expanded && (
                    <div className="divide-y divide-[#f0f2f7] px-5">
                      {/* Hotel Row */}
                      <div className="py-4">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy">
                            <FontAwesomeIcon icon={faBuilding} className="h-4 w-4 text-primary" aria-hidden="true" /> Hotel
                          </span>
                          <button
                            onClick={() => setPicker({ dayIdx: idx, type: "hotel" })}
                            className="text-xs font-bold uppercase text-primary hover:underline"
                          >
                            + Add Hotel
                          </button>
                        </div>
                        {day.hotels.map((h, hi) => (
                          <div key={hi} className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-peach/40 px-3.5 py-2 text-xs">
                            <span className="font-semibold text-navy">{h.name}</span>
                            <div className="flex items-center gap-2.5">
                              <Price amount={h.priceBase} className="font-bold text-primary" />
                              <button
                                type="button"
                                aria-label={`Remove ${h.name}`}
                                onClick={() =>
                                  setDays((arr) =>
                                    arr.map((d, i) =>
                                      i === idx ? { ...d, hotels: d.hotels.filter((_, x) => x !== hi) } : d
                                    )
                                  )
                                }
                                className="text-red-500 hover:text-red-700"
                              >
                                <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Activity Row */}
                      <div className="py-4">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy">
                            <FontAwesomeIcon icon={faCompass} className="h-4 w-4 text-primary" aria-hidden="true" /> Activity
                          </span>
                          <button
                            onClick={() => setPicker({ dayIdx: idx, type: "activity" })}
                            className="text-xs font-bold uppercase text-primary hover:underline"
                          >
                            + Add Activity
                          </button>
                        </div>
                        {day.activities.map((a, ai) => (
                          <div key={ai} className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-lavender/60 px-3.5 py-2 text-xs">
                            <span className="font-semibold text-navy">{a.name}</span>
                            <div className="flex items-center gap-2.5">
                              <Price amount={a.priceBase} className="font-bold text-primary" />
                              <button
                                type="button"
                                aria-label={`Remove ${a.name}`}
                                onClick={() =>
                                  setDays((arr) =>
                                    arr.map((d, i) =>
                                      i === idx ? { ...d, activities: d.activities.filter((_, x) => x !== ai) } : d
                                    )
                                  )
                                }
                                className="text-red-500 hover:text-red-700"
                              >
                                <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Transfer Row */}
                      <div className="py-4">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy">
                            <FontAwesomeIcon icon={faCar} className="h-4 w-4 text-primary" aria-hidden="true" /> Transfer
                          </span>
                          <button
                            onClick={() => setPicker({ dayIdx: idx, type: "transfer" })}
                            className="text-xs font-bold uppercase text-primary hover:underline"
                          >
                            + Add Transfer
                          </button>
                        </div>
                        {day.transfers.map((tr, ti) => (
                          <div key={ti} className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#f3f5fa] px-3.5 py-2 text-xs">
                            <span className="font-semibold text-navy">{tr.title}</span>
                            <div className="flex items-center gap-2.5">
                              <Price amount={tr.priceBase} className="font-bold text-primary" />
                              <button
                                type="button"
                                aria-label={`Remove ${tr.title}`}
                                onClick={() =>
                                  setDays((arr) =>
                                    arr.map((d, i) =>
                                      i === idx ? { ...d, transfers: d.transfers.filter((_, x) => x !== ti) } : d
                                    )
                                  )
                                }
                                className="text-red-500 hover:text-red-700"
                              >
                                <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              <div className="flex justify-end pt-4">
                <button
                  onClick={handleSubmitQuote}
                  disabled={submitting}
                  className="btn-primary px-8 py-3.5 text-sm shadow-pill"
                >
                  <FontAwesomeIcon icon={faPaperPlane} className="h-4 w-4" aria-hidden="true" />
                  {submitting ? "Submitting..." : "Submit For Quote"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Picker Modal for Add Hotel / Add Activity / Add Transfer */}
      {picker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold capitalize text-navy">
                Add {picker.type} — Day {days[picker.dayIdx]?.dayNumber}
              </h3>
              <button onClick={() => setPicker(null)} aria-label="Close picker" className="rounded-full p-1 hover:bg-gray-100">
                <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {picker.type === "hotel" &&
                catalog.hotels.map((h, i) => (
                  <div key={i} className="overflow-hidden rounded-2xl border border-[#eceef4]">
                    <img src={h.image} alt={h.name} className="h-32 w-full object-cover" />
                    <div className="p-3">
                      <p className="text-sm font-bold text-navy">{h.name}</p>
                      <p className="text-xs text-muted">{h.city} • {h.starRating}★</p>
                      <div className="mt-2 flex items-center justify-between">
                        <Price amount={h.pricePerNightBase} className="text-xs font-extrabold text-primary" />
                        <button
                          onClick={() => {
                            setDays((arr) =>
                              arr.map((d, idx) =>
                                idx === picker.dayIdx
                                  ? { ...d, hotels: [...d.hotels, { name: h.name, priceBase: h.pricePerNightBase, image: h.image }] }
                                  : d
                              )
                            );
                            setPicker(null);
                            showToast(`Added ${h.name}`);
                          }}
                          className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-white"
                        >
                          <FontAwesomeIcon icon={faCheck} className="mr-1 inline h-3 w-3" aria-hidden="true" /> Select
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

              {picker.type === "activity" &&
                catalog.activities.map((a, i) => (
                  <div key={i} className="overflow-hidden rounded-2xl border border-[#eceef4]">
                    <img src={a.image} alt={a.name} className="h-32 w-full object-cover" />
                    <div className="p-3">
                      <p className="text-sm font-bold text-navy">{a.name}</p>
                      <p className="text-xs text-muted">{a.city} • {a.durationHours} hrs</p>
                      <div className="mt-2 flex items-center justify-between">
                        <Price amount={a.pricePerPersonBase} className="text-xs font-extrabold text-primary" />
                        <button
                          onClick={() => {
                            setDays((arr) =>
                              arr.map((d, idx) =>
                                idx === picker.dayIdx
                                  ? { ...d, activities: [...d.activities, { name: a.name, priceBase: a.pricePerPersonBase, image: a.image }] }
                                  : d
                              )
                            );
                            setPicker(null);
                            showToast(`Added ${a.name}`);
                          }}
                          className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-white"
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

              {picker.type === "transfer" &&
                catalog.transfers.map((tr, i) => (
                  <div key={i} className="rounded-2xl border border-[#eceef4] p-4">
                    <p className="text-sm font-bold text-navy">{tr.title}</p>
                    <p className="text-xs text-muted">{tr.city} • {tr.vehicleType}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <Price amount={tr.priceBase} className="text-xs font-extrabold text-primary" />
                      <button
                        onClick={() => {
                          setDays((arr) =>
                            arr.map((d, idx) =>
                              idx === picker.dayIdx
                                ? { ...d, transfers: [...d.transfers, { title: tr.title, priceBase: tr.priceBase }] }
                                : d
                            )
                          );
                          setPicker(null);
                          showToast(`Added ${tr.title}`);
                        }}
                        className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-white"
                      >
                        Select
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
