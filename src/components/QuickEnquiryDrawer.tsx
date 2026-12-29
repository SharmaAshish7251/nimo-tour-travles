"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faXmark,
  faPaperPlane,
  faHeadset,
  faCircleCheck,
  faCalendarDays,
} from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";

function buildUpcomingMonths(count = 12): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    out.push(d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }));
  }
  return out;
}

export function QuickEnquiryDrawer() {
  const { enquiryOpen, enquiryDefaultDestination, closeEnquiry, user, showToast } = useApp();
  const upcomingMonths = buildUpcomingMonths(12);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [destination, setDestination] = useState("");
  const [travelDates, setTravelDates] = useState(upcomingMonths[0] || "");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [doneRef, setDoneRef] = useState<string | null>(null);

  useEffect(() => {
    if (!enquiryOpen) return;
    setDestination(enquiryDefaultDestination || "");
    setName(user?.name || "");
    setEmail(user?.email || "");
    setError("");
    setDoneRef(null);
  }, [enquiryDefaultDestination, user, enquiryOpen]);

  useEffect(() => {
    if (!enquiryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) closeEnquiry();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enquiryOpen, submitting, closeEnquiry]);

  if (!enquiryOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/advisor/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          destination: destination.trim() || "International Holiday",
          travelDates,
          nights: 5,
          adults: Math.max(1, Number(adults) || 2),
          children: Math.max(0, Number(children) || 0),
          budgetText: budget.trim(),
          notes: message.trim(),
          packageTitle: enquiryDefaultDestination || "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(String(data?.error || "Could not submit your request. Please try again."));
        return;
      }
      const ref = String(data?.referenceCode || "ENQ");
      setDoneRef(ref);
      setMessage("");
      showToast(`Request ${ref} received! Confirmation emailed.`);
    } catch {
      setError("Network error while submitting request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Talk to a Travel Expert"
      onClick={() => !submitting && closeEnquiry()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-navy px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
              <FontAwesomeIcon icon={faHeadset} className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-extrabold leading-tight">Talk to a Travel Expert</h3>
              <p className="text-[11px] text-white/70">
                Get a personalized callback &amp; quote in under 4 hours
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeEnquiry}
            aria-label="Close talk to expert modal"
            className="rounded-full p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[calc(88vh-72px)] overflow-y-auto p-6">
          {doneRef ? (
            <div className="space-y-3 py-4 text-center">
              <FontAwesomeIcon
                icon={faCircleCheck}
                className="mx-auto h-12 w-12 text-emerald-600"
                aria-hidden="true"
              />
              <h4 className="text-xl font-extrabold text-navy">Request Received!</h4>
              <p className="text-xs text-muted">
                Reference: <strong className="font-mono text-primary">{doneRef}</strong>
              </p>
              <p className="text-xs leading-relaxed text-gray-600">
                We logged your enquiry with our destination specialist and emailed a confirmation
                summary to <strong>{email}</strong>.
              </p>
              <button
                type="button"
                onClick={closeEnquiry}
                className="btn-primary mt-2 min-h-[42px] px-8 text-xs"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              {error && (
                <div className="rounded-xl bg-red-50 px-3.5 py-2.5 font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="exp-name" className="mb-1 block font-bold text-navy">
                    Full Name *
                  </label>
                  <input
                    id="exp-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="exp-email" className="mb-1 block font-bold text-navy">
                    Email Address *
                  </label>
                  <input
                    id="exp-email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="exp-phone" className="mb-1 block font-bold text-navy">
                    Phone / WhatsApp *
                  </label>
                  <input
                    id="exp-phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="exp-dest" className="mb-1 block font-bold text-navy">
                    Destination / Package *
                  </label>
                  <input
                    id="exp-dest"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Dubai, Thailand"
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="exp-month" className="mb-1 flex items-center gap-1 font-bold text-navy">
                    <FontAwesomeIcon icon={faCalendarDays} className="h-3 w-3 text-primary" aria-hidden="true" />
                    Preferred Travel Month
                  </label>
                  <select
                    id="exp-month"
                    value={travelDates}
                    onChange={(e) => setTravelDates(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] bg-white px-3 outline-none focus:border-primary"
                  >
                    {upcomingMonths.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                    <option value="Flexible Dates">Flexible / Not Sure Yet</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="exp-budget" className="mb-1 block font-bold text-navy">
                    Budget (Optional)
                  </label>
                  <input
                    id="exp-budget"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="e.g. ₹80,000"
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exp-adults" className="mb-1 block font-bold text-navy">
                    Adults
                  </label>
                  <input
                    id="exp-adults"
                    type="number"
                    min={1}
                    max={20}
                    value={adults}
                    onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 2))}
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="exp-children" className="mb-1 block font-bold text-navy">
                    Children
                  </label>
                  <input
                    id="exp-children"
                    type="number"
                    min={0}
                    max={15}
                    value={children}
                    onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="exp-msg" className="mb-1 block font-bold text-navy">
                  Message / Special Requests
                </label>
                <textarea
                  id="exp-msg"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Preferred hotel category, flight needs, honeymoon/birthday surprises..."
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary min-h-[44px] w-full text-sm disabled:opacity-60"
              >
                <FontAwesomeIcon icon={faPaperPlane} className="h-3.5 w-3.5" aria-hidden="true" />
                {submitting ? "Sending Request..." : "Request Expert Callback"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
