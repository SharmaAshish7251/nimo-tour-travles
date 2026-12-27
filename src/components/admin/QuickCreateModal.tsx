"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark, faPlus } from "@fortawesome/free-solid-svg-icons";

interface Props {
  kind: "booking" | "enquiry";
  defaultAgentName: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
  showToast: (msg: string, type?: "success" | "error") => void;
}

export function QuickCreateModal({ kind, defaultAgentName, onClose, onCreated, showToast }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [nights, setNights] = useState("4");
  const [adults, setAdults] = useState("2");
  const [children, setChildren] = useState("0");
  const [amount, setAmount] = useState("50000");
  const [paidAmount, setPaidAmount] = useState("0");
  const [paymentStatus, setPaymentStatus] = useState("unpaid");
  const [assignedAgentName, setAssignedAgentName] = useState(defaultAgentName || "");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.trim() || !title.trim()) {
      showToast("Customer name, email, and trip title are required.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          customerName,
          customerEmail,
          customerPhone,
          title,
          destination,
          startDate,
          nights: Math.max(1, Math.floor(Number(nights) || 4)),
          adults: Math.max(1, Math.floor(Number(adults) || 2)),
          children: Math.max(0, Math.floor(Number(children) || 0)),
          amount: Math.max(0, Math.round(Number(amount) || 0)),
          paidAmount: Math.max(0, Math.round(Number(paidAmount) || 0)),
          paymentStatus,
          assignedAgentName,
          notes,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || `Failed to create ${kind}`, "error");
        return;
      }
      showToast(
        kind === "booking"
          ? `Booking ${d?.booking?.referenceCode ?? ""} created!`
          : `Enquiry ${d?.enquiry?.referenceCode ?? ""} created!`
      );
      await onCreated();
      onClose();
    } catch {
      showToast("Network error creating record", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
              Walk-in / Phone Entry
            </p>
            <h2 className="text-lg font-extrabold text-navy">
              Create {kind === "booking" ? "Booking" : "Enquiry"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f3f5fa] text-navy hover:bg-[#e5e8f0]"
          >
            <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-bold text-navy">Customer Name *</label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rohan Sharma"
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-navy">Customer Email *</label>
            <input
              required
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="rohan@example.com"
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-navy">Phone</label>
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-navy">Assigned Agent</label>
            <input
              value={assignedAgentName}
              onChange={(e) => setAssignedAgentName(e.target.value)}
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-bold text-navy">Trip / Package Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Dubai Family Escape (4N/5D)"
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-navy">Destination</label>
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Dubai"
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-navy">Start Date</label>
            <input
              type="date"
              min={today}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:col-span-2">
            <div>
              <label className="mb-1 block font-bold text-navy">Nights</label>
              <input
                type="number"
                min={1}
                step={1}
                value={nights}
                onChange={(e) => setNights(e.target.value)}
                className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-navy">Adults</label>
              <input
                type="number"
                min={1}
                step={1}
                value={adults}
                onChange={(e) => setAdults(e.target.value)}
                className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-navy">Children</label>
              <input
                type="number"
                min={0}
                step={1}
                value={children}
                onChange={(e) => setChildren(e.target.value)}
                className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold text-navy">
              {kind === "booking" ? "Total Price (INR)" : "Quoted Price (INR)"}
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>

          {kind === "booking" && (
            <>
              <div>
                <label className="mb-1 block font-bold text-navy">Paid Amount (INR)</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-navy">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            </>
          )}

          {kind === "enquiry" && (
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold text-navy">Customer Message / Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Special requests, hotel preferences, flight needs..."
                className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
              />
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-outline min-h-[38px] text-xs">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary min-h-[38px] text-xs disabled:opacity-60"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Creating..." : `Create ${kind === "booking" ? "Booking" : "Enquiry"}`}
          </button>
        </div>
      </form>
    </div>
  );
}
