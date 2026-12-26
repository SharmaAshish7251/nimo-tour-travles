"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlane,
  faCar,
  faPassport,
  faShieldHalved,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";

export interface BookingFulfillmentData {
  flights: any[];
  transfers: any[];
  visaItems: any[];
  insuranceItems: any[];
}

interface Props {
  booking: BookingFulfillmentData;
  onChange: (patch: Partial<BookingFulfillmentData>) => void;
}

type TabKey = "flights" | "transfers" | "visa" | "insurance";

const TABS: { key: TabKey; label: string; icon: any }[] = [
  { key: "flights", label: "Flights", icon: faPlane },
  { key: "transfers", label: "Transfers", icon: faCar },
  { key: "visa", label: "Visa", icon: faPassport },
  { key: "insurance", label: "Insurance", icon: faShieldHalved },
];

export function BookingFulfillmentEditor({ booking, onChange }: Props) {
  const [tab, setTab] = useState<TabKey>("flights");

  const flights = Array.isArray(booking?.flights) ? booking.flights : [];
  const transfers = Array.isArray(booking?.transfers) ? booking.transfers : [];
  const visaItems = Array.isArray(booking?.visaItems) ? booking.visaItems : [];
  const insuranceItems = Array.isArray(booking?.insuranceItems) ? booking.insuranceItems : [];

  const counts: Record<TabKey, number> = {
    flights: flights.length,
    transfers: transfers.length,
    visa: visaItems.length,
    insurance: insuranceItems.length,
  };

  const updateItem = (field: keyof BookingFulfillmentData, idx: number, patch: Record<string, any>) => {
    const list = Array.isArray(booking?.[field]) ? [...booking[field]] : [];
    list[idx] = { ...(list[idx] ?? {}), ...patch };
    onChange({ [field]: list });
  };

  const removeItem = (field: keyof BookingFulfillmentData, idx: number) => {
    const list = Array.isArray(booking?.[field]) ? booking[field].filter((_, i) => i !== idx) : [];
    onChange({ [field]: list });
  };

  const addFlight = () =>
    onChange({
      flights: [
        ...flights,
        {
          airline: "",
          flightNumber: "",
          pnr: "",
          from: "",
          to: "",
          departureAt: "",
          arrivalAt: "",
          status: "Confirmed",
        },
      ],
    });

  const addTransfer = () =>
    onChange({
      transfers: [
        ...transfers,
        {
          title: "",
          vehicleType: "Private Sedan",
          pickupLocation: "",
          dropLocation: "",
          driverName: "",
          driverPhone: "",
        },
      ],
    });

  const addVisa = () =>
    onChange({
      visaItems: [
        ...visaItems,
        { country: "", applicantName: "", status: "Documents Pending" },
      ],
    });

  const addInsurance = () =>
    onChange({
      insuranceItems: [
        ...insuranceItems,
        { provider: "NIMOShield Global", policyNumber: "", coverageAmount: "$100,000", status: "Active" },
      ],
    });

  return (
    <div className="space-y-3 border-t border-[#eceef4] pt-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          Fulfillment Quick-Editors
        </p>
        <span className="text-[10px] text-muted">Synced to Customer Portal on Save</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-bold transition ${
              tab === t.key
                ? "border-primary bg-peach text-primary"
                : "border-[#e3e6ee] bg-white text-gray-600 hover:bg-[#f8f9fc]"
            }`}
          >
            <FontAwesomeIcon icon={t.icon} className="h-3 w-3" aria-hidden="true" />
            <span>{t.label}</span>
            <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] text-navy">
              {counts[t.key]}
            </span>
          </button>
        ))}
      </div>

      {/* FLIGHTS */}
      {tab === "flights" && (
        <div className="space-y-2.5">
          {flights.length === 0 && (
            <p className="rounded-xl border border-dashed border-gray-200 py-4 text-center text-xs text-muted">
              No flights attached yet.
            </p>
          )}
          {flights.map((f, i) => (
            <div key={i} className="space-y-2 rounded-xl border border-[#e3e6ee] bg-[#fafbfe] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-navy">Flight #{i + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem("flights", i)}
                  aria-label={`Remove flight ${i + 1}`}
                  className="text-red-500 hover:text-red-700"
                >
                  <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  placeholder="Airline (e.g. IndiGo)"
                  value={f?.airline ?? ""}
                  onChange={(e) => updateItem("flights", i, { airline: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Flight # (e.g. 6E-102)"
                  value={f?.flightNumber ?? ""}
                  onChange={(e) => updateItem("flights", i, { flightNumber: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="PNR Code"
                  value={f?.pnr ?? ""}
                  onChange={(e) => updateItem("flights", i, { pnr: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <select
                  value={f?.status ?? "Confirmed"}
                  onChange={(e) => updateItem("flights", i, { status: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="Confirmed">Confirmed</option>
                  <option value="Pending">Pending</option>
                  <option value="Delayed">Delayed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <input
                  placeholder="From (e.g. DEL)"
                  value={f?.from ?? ""}
                  onChange={(e) => updateItem("flights", i, { from: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="To (e.g. DXB)"
                  value={f?.to ?? ""}
                  onChange={(e) => updateItem("flights", i, { to: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Departure (YYYY-MM-DD HH:mm)"
                  value={f?.departureAt ?? ""}
                  onChange={(e) => updateItem("flights", i, { departureAt: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Arrival (YYYY-MM-DD HH:mm)"
                  value={f?.arrivalAt ?? ""}
                  onChange={(e) => updateItem("flights", i, { arrivalAt: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addFlight}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-dashed border-primary px-3.5 py-1.5 text-[11px] font-bold text-primary hover:bg-peach"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
            Add Flight
          </button>
        </div>
      )}

      {/* TRANSFERS */}
      {tab === "transfers" && (
        <div className="space-y-2.5">
          {transfers.length === 0 && (
            <p className="rounded-xl border border-dashed border-gray-200 py-4 text-center text-xs text-muted">
              No transfers assigned yet.
            </p>
          )}
          {transfers.map((tr, i) => (
            <div key={i} className="space-y-2 rounded-xl border border-[#e3e6ee] bg-[#fafbfe] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-navy">Transfer #{i + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem("transfers", i)}
                  aria-label={`Remove transfer ${i + 1}`}
                  className="text-red-500 hover:text-red-700"
                >
                  <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  placeholder="Title (e.g. Airport to Hotel)"
                  value={tr?.title ?? ""}
                  onChange={(e) => updateItem("transfers", i, { title: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Vehicle (e.g. Private SUV)"
                  value={tr?.vehicleType ?? ""}
                  onChange={(e) => updateItem("transfers", i, { vehicleType: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Pickup Location"
                  value={tr?.pickupLocation ?? ""}
                  onChange={(e) => updateItem("transfers", i, { pickupLocation: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Drop Location"
                  value={tr?.dropLocation ?? ""}
                  onChange={(e) => updateItem("transfers", i, { dropLocation: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Driver Name"
                  value={tr?.driverName ?? ""}
                  onChange={(e) => updateItem("transfers", i, { driverName: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Driver Phone"
                  value={tr?.driverPhone ?? ""}
                  onChange={(e) => updateItem("transfers", i, { driverPhone: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addTransfer}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-dashed border-primary px-3.5 py-1.5 text-[11px] font-bold text-primary hover:bg-peach"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
            Add Transfer
          </button>
        </div>
      )}

      {/* VISA */}
      {tab === "visa" && (
        <div className="space-y-2.5">
          {visaItems.length === 0 && (
            <p className="rounded-xl border border-dashed border-gray-200 py-4 text-center text-xs text-muted">
              No visa applications tracked yet.
            </p>
          )}
          {visaItems.map((v, i) => (
            <div key={i} className="space-y-2 rounded-xl border border-[#e3e6ee] bg-[#fafbfe] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-navy">Visa #{i + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem("visaItems", i)}
                  aria-label={`Remove visa item ${i + 1}`}
                  className="text-red-500 hover:text-red-700"
                >
                  <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  placeholder="Country (e.g. UAE)"
                  value={v?.country ?? ""}
                  onChange={(e) => updateItem("visaItems", i, { country: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Applicant Name"
                  value={v?.applicantName ?? ""}
                  onChange={(e) => updateItem("visaItems", i, { applicantName: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <select
                  value={v?.status ?? "Documents Pending"}
                  onChange={(e) => updateItem("visaItems", i, { status: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="Documents Pending">Documents Pending</option>
                  <option value="Submitted">Submitted</option>
                  <option value="In Review">In Review</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addVisa}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-dashed border-primary px-3.5 py-1.5 text-[11px] font-bold text-primary hover:bg-peach"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
            Add Visa Item
          </button>
        </div>
      )}

      {/* INSURANCE */}
      {tab === "insurance" && (
        <div className="space-y-2.5">
          {insuranceItems.length === 0 && (
            <p className="rounded-xl border border-dashed border-gray-200 py-4 text-center text-xs text-muted">
              No insurance policies linked yet.
            </p>
          )}
          {insuranceItems.map((ins, i) => (
            <div key={i} className="space-y-2 rounded-xl border border-[#e3e6ee] bg-[#fafbfe] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-navy">Policy #{i + 1}</span>
                <button
                  type="button"
                  onClick={() => removeItem("insuranceItems", i)}
                  aria-label={`Remove insurance policy ${i + 1}`}
                  className="text-red-500 hover:text-red-700"
                >
                  <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  placeholder="Provider"
                  value={ins?.provider ?? ""}
                  onChange={(e) => updateItem("insuranceItems", i, { provider: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Policy Number"
                  value={ins?.policyNumber ?? ""}
                  onChange={(e) => updateItem("insuranceItems", i, { policyNumber: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  placeholder="Coverage (e.g. $100,000)"
                  value={ins?.coverageAmount ?? ""}
                  onChange={(e) => updateItem("insuranceItems", i, { coverageAmount: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                />
                <select
                  value={ins?.status ?? "Active"}
                  onChange={(e) => updateItem("insuranceItems", i, { status: e.target.value })}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Expired">Expired</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addInsurance}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-dashed border-primary px-3.5 py-1.5 text-[11px] font-bold text-primary hover:bg-peach"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
            Add Insurance Policy
          </button>
        </div>
      )}
    </div>
  );
}
