"use client";

import { useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faCircleCheck, faPaperPlane, faSuitcaseRolling } from "@fortawesome/free-solid-svg-icons";

function buildUpcomingMonths(count = 12): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    out.push(d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }));
  }
  return out;
}
import { useApp } from "@/components/AppProvider";
import { formatPrice } from "@/lib/utils";
import type { AdvisorPackageDTO, AdvisorPlanDTO, ChatMessageDTO } from "@/components/advisorTypes";

interface Props {
  destination: string;
  pkg?: AdvisorPackageDTO | null;
  plan?: AdvisorPlanDTO | null;
  defaultAdults?: number;
  recentMessages?: ChatMessageDTO[];
  onSubmitted?: (referenceCode: string, summaryText: string) => void;
}

export function InlineQuoteCard({
  destination,
  pkg,
  plan,
  defaultAdults = 2,
  recentMessages = [],
  onSubmitted,
}: Props) {
  const { user, currency, showToast } = useApp();

  const initialNights = Math.max(1, Number(pkg?.nights ?? plan?.nights) || 5);
  const initialAdults = Math.max(1, Number(defaultAdults) || 2);
  const perPerson = Number(pkg?.pricePerPersonBase) || 0;
  const estBudgetNum =
    perPerson > 0 ? perPerson * initialAdults : Number(plan?.estimatedTotalINR) || 0;

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [dest, setDest] = useState(
    destination || pkg?.destinationName || plan?.destination || ""
  );
  const upcomingMonths = buildUpcomingMonths(12);
  const todayIso = new Date().toISOString().slice(0, 10);
  const [dateMode, setDateMode] = useState<"month" | "exact">("month");
  const [dates, setDates] = useState(upcomingMonths[0] || "");
  const [nights, setNights] = useState(initialNights);
  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(0);
  const [budgetEdited, setBudgetEdited] = useState(false);
  const [budget, setBudget] = useState(
    estBudgetNum > 0 ? formatPrice(estBudgetNum, currency) : ""
  );

  const packageTitle = String(pkg?.title || plan?.title || "").trim();
  const autoNotes = (() => {
    const parts: string[] = [];
    if (packageTitle) {
      parts.push(
        `Interested in: ${packageTitle} (${initialNights}N/${initialNights + 1}D${
          pkg?.destinationName || plan?.destination
            ? ` · ${pkg?.destinationName || plan?.destination}`
            : ""
        })`
      );
    }
    if (pkg?.routeSummary || plan?.routeSummary) {
      parts.push(`Route: ${pkg?.routeSummary || plan?.routeSummary}`);
    }
    if (perPerson > 0) {
      parts.push(`Base Price: ${formatPrice(perPerson, currency)}/adult`);
    }
    if (Array.isArray(pkg?.highlights) && pkg.highlights.length > 0) {
      parts.push(`Highlights: ${pkg.highlights.slice(0, 3).join(", ")}`);
    }
    return parts.join(" | ");
  })();

  const [notes, setNotes] = useState(autoNotes);
  const [submitting, setSubmitting] = useState(false);
  const [doneRef, setDoneRef] = useState<string | null>(null);

  const recalcBudget = (nextAdults: number, nextChildren: number) => {
    if (budgetEdited || perPerson <= 0) return;
    const est = Math.round(perPerson * nextAdults + perPerson * 0.5 * nextChildren);
    setBudget(formatPrice(est, currency));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const chatSummary = (Array.isArray(recentMessages) ? recentMessages : [])
        .slice(-8)
        .map((m) => `${m.role === "user" ? "Customer" : "Advisor"}: ${m.content}`)
        .join("\n");

      const res = await fetch("/api/advisor/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          destination: dest || "Custom Holiday",
          travelDates: dates,
          nights: Math.max(1, Number(nights) || 5),
          adults: Math.max(1, Number(adults) || 2),
          children: Math.max(0, Number(children) || 0),
          budgetText: budget,
          notes,
          packageTitle,
          chatSummary,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(String(d?.error || "Could not submit request."), "error");
        return;
      }
      const ref = String(d?.referenceCode || "ENQ");
      setDoneRef(ref);
      showToast(`Request ${ref} submitted! Confirmation emailed.`);
      onSubmitted?.(
        ref,
        `Booking / quote request ${ref} submitted for ${packageTitle || dest}.`
      );
    } catch {
      showToast("Network error submitting request.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (doneRef) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs">
        <div className="flex items-start gap-2.5">
          <FontAwesomeIcon
            icon={faCircleCheck}
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-extrabold text-emerald-900">
              Request Submitted — <span className="font-mono text-primary">{doneRef}</span>
            </p>
            <p className="text-[11px] leading-relaxed text-emerald-800">
              We raised your query in our team panel for{" "}
              <strong>{packageTitle || dest || "your trip"}</strong> and emailed a full summary to{" "}
              <strong>{email}</strong>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2.5 rounded-2xl border border-primary/25 bg-white p-3.5 text-xs shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#f0f2f7] pb-2">
        <p className="flex items-center gap-1.5 font-extrabold text-navy">
          <FontAwesomeIcon icon={faSuitcaseRolling} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          {packageTitle ? `Book / Quote: ${packageTitle}` : "Quick Trip Details"}
        </p>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-peach px-2.5 py-0.5 text-[9px] font-bold uppercase text-primary">
          Auto-filled
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full Name *"
          className="min-h-[38px] rounded-xl border border-[#e3e6ee] px-3 text-xs outline-none focus:border-primary"
        />
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address *"
          className="min-h-[38px] rounded-xl border border-[#e3e6ee] px-3 text-xs outline-none focus:border-primary"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone / WhatsApp *"
          className="min-h-[38px] rounded-xl border border-[#e3e6ee] px-3 text-xs outline-none focus:border-primary"
        />
        <input
          required
          value={dest}
          onChange={(e) => setDest(e.target.value)}
          placeholder="Destination *"
          className="min-h-[38px] rounded-xl border border-[#e3e6ee] px-3 text-xs outline-none focus:border-primary"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] font-bold text-muted">
              <FontAwesomeIcon icon={faCalendarDays} className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
              {dateMode === "month" ? "Travel Month *" : "Departure Date *"}
            </span>
            <button
              type="button"
              onClick={() => {
                const nextMode = dateMode === "month" ? "exact" : "month";
                setDateMode(nextMode);
                setDates(nextMode === "month" ? upcomingMonths[0] || "" : todayIso);
              }}
              className="text-[9px] font-bold text-primary hover:underline"
            >
              {dateMode === "month" ? "Exact date" : "Pick month"}
            </button>
          </div>
          {dateMode === "month" ? (
            <select
              required
              aria-label="Travel month"
              value={dates}
              onChange={(e) => setDates(e.target.value)}
              className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] bg-white px-2.5 text-xs outline-none focus:border-primary"
            >
              {upcomingMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
              <option value="Flexible Dates">Flexible / Not Sure Yet</option>
            </select>
          ) : (
            <input
              required
              type="date"
              min={todayIso}
              aria-label="Preferred departure date"
              value={dates}
              onChange={(e) => setDates(e.target.value)}
              className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] bg-white px-2.5 text-xs outline-none focus:border-primary"
            />
          )}
        </div>
        <div className="space-y-0.5">
          <span className="block text-[10px] font-bold text-muted">Est. Budget</span>
          <input
            value={budget}
            onChange={(e) => {
              setBudgetEdited(true);
              setBudget(e.target.value);
            }}
            placeholder="Budget"
            className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] px-3 text-xs outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <label className="space-y-0.5">
          <span className="text-[10px] font-bold text-muted">Nights</span>
          <input
            type="number"
            min={1}
            max={30}
            value={nights}
            onChange={(e) => setNights(Math.max(1, Number(e.target.value) || 5))}
            className="min-h-[36px] w-full rounded-xl border border-[#e3e6ee] px-2.5 text-xs outline-none focus:border-primary"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[10px] font-bold text-muted">Adults</span>
          <input
            type="number"
            min={1}
            max={20}
            value={adults}
            onChange={(e) => {
              const next = Math.max(1, Number(e.target.value) || 1);
              setAdults(next);
              recalcBudget(next, children);
            }}
            className="min-h-[36px] w-full rounded-xl border border-[#e3e6ee] px-2.5 text-xs outline-none focus:border-primary"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-[10px] font-bold text-muted">Children</span>
          <input
            type="number"
            min={0}
            max={15}
            value={children}
            onChange={(e) => {
              const next = Math.max(0, Number(e.target.value) || 0);
              setChildren(next);
              recalcBudget(adults, next);
            }}
            className="min-h-[36px] w-full rounded-xl border border-[#e3e6ee] px-2.5 text-xs outline-none focus:border-primary"
          />
        </label>
      </div>

      <textarea
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Any hotel preference, flights, or special notes..."
        className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-xs outline-none focus:border-primary"
      />

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary min-h-[40px] w-full text-xs disabled:opacity-60"
      >
        <FontAwesomeIcon icon={faPaperPlane} className="h-3 w-3" aria-hidden="true" />
        {submitting ? "Submitting..." : "Submit Request & Email Summary"}
      </button>
    </form>
  );
}
