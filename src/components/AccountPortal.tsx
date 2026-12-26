"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faLocationDot,
  faClock,
  faCircleCheck,
  faCircleXmark,
  faPlane,
  faCar,
  faShieldHalved,
  faFileLines,
  faUsers,
  faCommentDots,
  faNoteSticky,
  faMap,
  faPaperPlane,
} from "@fortawesome/free-solid-svg-icons";
import { Price } from "@/components/Price";
import { useApp } from "@/components/AppProvider";

const DEMO_BOOKINGS = [
  {
    _id: "demo-bk-1",
    referenceCode: "VT-BK-202501",
    title: "Most Wanted Thailand Holiday",
    subtitle: "2 Nights Krabi, 3 Nights Phuket",
    routeSummary: "Krabi to Phuket",
    coverImage: "/images/figma/raw_20.png",
    nights: 5,
    days: 6,
    startDate: "2025-07-12",
    endDate: "2025-07-17",
    status: "upcoming",
    paymentStatus: "paid",
    totalPriceBase: 125966,
    travellers: [
      { fullName: "Ajay Khanna", type: "adult", nationality: "Indian", passportNumber: "N8472910" },
      { fullName: "Meera Khanna", type: "adult", nationality: "Indian", passportNumber: "N8472911" },
    ],
    flights: [
      { airline: "Thai Airways", flightNumber: "TG-316", pnr: "VT89TH", from: "DEL", to: "HKT", departureAt: "2025-07-12 03:45", arrivalAt: "2025-07-12 09:20", status: "Confirmed" },
    ],
    transfers: [
      { title: "Krabi Airport to Hotel", vehicleType: "Private Sedan", pickupLocation: "KBV Airport", dropLocation: "Krabi Cliffside Villas", driverName: "Somchai K.", driverPhone: "+66 81 234 5678" },
    ],
    visaItems: [
      { country: "Thailand", applicantName: "Ajay Khanna", status: "Approved" },
      { country: "Thailand", applicantName: "Meera Khanna", status: "Approved" },
    ],
    insuranceItems: [
      { provider: "VacayShield Global", policyNumber: "VS-991042", coverageAmount: "$100,000", status: "Active" },
    ],
    communication: [
      { senderName: "Priya Mehta", senderRole: "agent", message: "Welcome aboard! Your Krabi & Phuket vouchers are confirmed.", createdAt: "2025-06-20 11:00" },
    ],
    notes: [
      { authorName: "Priya Mehta", content: "Vegetarian breakfast noted with both resorts.", createdAt: "2025-06-20 11:15" },
    ],
  },
];

const DEMO_ENQUIRIES = [
  {
    _id: "demo-enq-1",
    referenceCode: "VT-ENQ-202501",
    title: "Custom Dubai & Abu Dhabi Escape",
    subtitle: "4 Nights Dubai, 1 Night Abu Dhabi",
    routeSummary: "Dubai → Abu Dhabi",
    coverImage: "/images/figma/raw_5.jpeg",
    nights: 5,
    days: 6,
    startDate: "2025-09-10",
    endDate: "2025-09-15",
    status: "quoted",
    totalPriceBase: 148000,
    travellers: [{ fullName: "Ajay Khanna", type: "adult", nationality: "Indian", passportNumber: "N8472910" }],
    flights: [],
    transfers: [],
    visaItems: [{ country: "UAE", applicantName: "Ajay Khanna", status: "Documents Pending" }],
    insuranceItems: [],
    communication: [
      { senderName: "Priya Mehta", senderRole: "agent", message: "We prepared a custom quote including Burj Vista Grand and Yas Island passes.", createdAt: "2025-06-22 10:15" },
    ],
    notes: [],
  },
];

const DETAIL_TABS = [
  { id: "itineraries", label: "Itineraries", icon: faMap },
  { id: "travellers", label: "Travellers", icon: faUsers },
  { id: "flights", label: "Flights", icon: faPlane },
  { id: "transfer", label: "Transfer", icon: faCar },
  { id: "visa", label: "Visa", icon: faFileLines },
  { id: "insurance", label: "Insurance", icon: faShieldHalved },
  { id: "communication", label: "Communication", icon: faCommentDots },
  { id: "notes", label: "Notes", icon: faNoteSticky },
] as const;

export function AccountPortal({
  mode,
  initialItems,
}: {
  mode: "bookings" | "enquiries";
  initialItems: any[];
}) {
  const { showToast } = useApp();
  const items = useMemo(
    () => (initialItems?.length > 0 ? initialItems : mode === "bookings" ? DEMO_BOOKINGS : DEMO_ENQUIRIES),
    [initialItems, mode]
  );
  const [statusTab, setStatusTab] = useState<string>(mode === "bookings" ? "upcoming" : "all");
  const [selected, setSelected] = useState<any | null>(null);
  const [detailTab, setDetailTab] = useState<(typeof DETAIL_TABS)[number]["id"]>("itineraries");
  const [msgText, setMsgText] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [travellers, setTravellers] = useState<any[]>([]);
  const [newTraveller, setNewTraveller] = useState({ fullName: "", type: "adult", nationality: "Indian", passportNumber: "" });
  const [notes, setNotes] = useState<any[]>([]);
  const [noteText, setNoteText] = useState("");

  const visibleItems = useMemo(
    () =>
      items.filter((item) => {
        if (mode === "enquiries") {
          return statusTab === "all" ? true : item?.status === statusTab;
        }
        return item?.status === statusTab;
      }),
    [items, mode, statusTab]
  );

  const openDetail = (item: any) => {
    setSelected(item);
    setMessages(Array.isArray(item?.communication) ? item.communication : []);
    setTravellers(Array.isArray(item?.travellers) ? item.travellers : []);
    setNotes(Array.isArray(item?.notes) ? item.notes : []);
    setDetailTab("itineraries");
  };

  const addTraveller = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTraveller.fullName.trim()) return;
    setTravellers((prev) => [...prev, { ...newTraveller, fullName: newTraveller.fullName.trim() }]);
    setNewTraveller({ fullName: "", type: "adult", nationality: "Indian", passportNumber: "" });
    showToast("Traveller added to trip!");
  };

  const addNote = () => {
    if (!noteText.trim()) return;
    setNotes((prev) => [
      { authorName: "You", content: noteText.trim(), createdAt: "Just now" },
      ...prev,
    ]);
    setNoteText("");
    showToast("Note saved!");
  };

  const sendMessage = () => {
    if (!msgText.trim()) return;
    setMessages((m) => [
      ...m,
      { senderName: "You", senderRole: "customer", message: msgText.trim(), createdAt: "Just now" },
    ]);
    setMsgText("");
    showToast("Message sent to your travel expert!");
  };

  return (
    <div className="min-h-[75vh] bg-[#f8f9fc] pb-16">
      {/* Header Wash (exact Figma My Bookings screen) */}
      <div className="hero-wash border-b border-[#eceef4] py-8">
        <div className="container-vt flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-muted">
              My Account &gt; <strong className="text-navy">{mode === "bookings" ? "My Bookings" : "My Enquiries"}</strong>
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-navy">
              {mode === "bookings" ? "My Bookings" : "My Enquiries"}
            </h1>
          </div>
          <div className="flex gap-2">
            <Link href="/account/bookings" className={`rounded-full px-4 py-2 text-xs font-bold ${mode === "bookings" ? "bg-primary text-white" : "bg-white text-navy"}`}>
              My Bookings
            </Link>
            <Link href="/account/enquiries" className={`rounded-full px-4 py-2 text-xs font-bold ${mode === "enquiries" ? "bg-primary text-white" : "bg-white text-navy"}`}>
              My Enquiries
            </Link>
            <Link href="/account/profile" className="rounded-full bg-white px-4 py-2 text-xs font-bold text-navy hover:text-primary">
              My Profile
            </Link>
          </div>
        </div>
      </div>

      {/* Dark Navy Tab Bar (exact Figma 3401:8591) */}
      <div className="bg-navy text-white">
        <div className="container-vt flex gap-6 overflow-x-auto text-sm font-semibold">
          {(mode === "bookings"
            ? [
                { id: "upcoming", label: "Upcoming", icon: faClock },
                { id: "cancelled", label: "Cancelled", icon: faCircleXmark },
                { id: "completed", label: "Completed", icon: faCircleCheck },
              ]
            : [
                { id: "all", label: "All Enquiries", icon: faCommentDots },
                { id: "pending", label: "Pending", icon: faClock },
                { id: "quoted", label: "Quoted", icon: faFileLines },
                { id: "converted", label: "Converted", icon: faCircleCheck },
              ]
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => { setStatusTab(t.id); setSelected(null); }}
              className={`flex shrink-0 items-center gap-2 border-b-4 py-3.5 transition ${
                statusTab === t.id
                  ? "border-primary text-white"
                  : "border-transparent text-white/60 hover:text-white"
              }`}
            >
              <FontAwesomeIcon icon={t.icon} className="h-4 w-4" aria-hidden="true" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="container-vt mt-8">
        {!selected ? (
          <div className="space-y-4">
            {visibleItems.length === 0 ? (
              <div className="card-vt p-12 text-center">
                <p className="text-lg font-bold text-navy">No {statusTab} {mode} found</p>
                <Link href="/packages" className="btn-primary mt-4">Explore Packages</Link>
              </div>
            ) : (
              visibleItems.map((item) => (
                <div key={item._id || item.referenceCode} className="card-vt grid grid-cols-1 overflow-hidden md:grid-cols-12">
                  <div className="md:col-span-4">
                    <img
                      src={item.coverImage || "/images/figma/raw_20.png"}
                      alt={item.title}
                      className="h-52 w-full object-cover md:h-full"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 md:col-span-8">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                            {item.referenceCode}
                          </p>
                          <h2 className="mt-0.5 text-xl font-bold text-navy">{item.title}</h2>
                          <p className="text-xs text-muted">{item.subtitle}</p>
                        </div>
                        <span className="rounded-full bg-peach px-3 py-1 text-xs font-bold text-primary">
                          {item.nights}N/{item.days}D
                        </span>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-5 text-xs text-gray-600">
                        <span className="inline-flex items-center gap-1.5"><FontAwesomeIcon icon={faLocationDot} className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> {item.routeSummary}</span>
                        <span className="inline-flex items-center gap-1.5"><FontAwesomeIcon icon={faCalendarDays} className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> {item.startDate} to {item.endDate}</span>
                      </div>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f2f7] pt-4">
                      <div>
                        <span className="text-[11px] text-muted">{mode === "bookings" ? "Total Paid" : "Estimated Quote"}</span>
                        <p className="text-lg font-extrabold text-navy">
                          <Price amount={item.totalPriceBase || item.quotedPriceBase || 62983} />
                        </p>
                      </div>
                      <button onClick={() => openDetail(item)} className="btn-primary px-6 py-2 text-xs">
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* Full 8-Tab Detail Portal matching Figma My Booking Detail / My Enquiries Detail */
          <div className="card-vt overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceef4] bg-lavender/60 px-6 py-4">
              <div>
                <button onClick={() => setSelected(null)} className="text-xs font-bold text-primary hover:underline">
                  ← Back to {mode === "bookings" ? "My Bookings" : "My Enquiries"}
                </button>
                <h2 className="mt-1 text-xl font-extrabold text-navy">{selected.title}</h2>
                <p className="text-xs text-muted">{selected.referenceCode} • {selected.routeSummary}</p>
              </div>
              <span className="rounded-full bg-navy px-4 py-1.5 text-xs font-bold uppercase text-white">
                {selected.status}
              </span>
            </div>

            {/* 8 Sub-Tabs */}
            <div className="flex gap-1 overflow-x-auto border-b border-[#eceef4] bg-white px-4">
              {DETAIL_TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setDetailTab(t.id)}
                  className={`flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-3 text-xs font-bold transition ${
                    detailTab === t.id
                      ? "border-primary text-primary"
                      : "border-transparent text-muted hover:text-navy"
                  }`}
                >
                  <FontAwesomeIcon icon={t.icon} className="h-3.5 w-3.5" aria-hidden="true" /> {t.label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {detailTab === "itineraries" && (
                <div className="space-y-3 text-sm text-gray-700">
                  <p className="font-bold text-navy">{selected.nights} Nights / {selected.days} Days — {selected.subtitle}</p>
                  <p className="text-xs text-muted">Full day-by-day voucher &amp; schedule confirmed for {selected.startDate} to {selected.endDate}.</p>
                </div>
              )}

              {detailTab === "travellers" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {travellers.length === 0 ? (
                      <p className="text-sm text-muted sm:col-span-2">No travellers added yet.</p>
                    ) : (
                      travellers.map((tr: any, i: number) => (
                        <div key={i} className="rounded-xl border border-[#eceef4] p-4 text-sm">
                          <p className="font-bold text-navy">{tr?.fullName ?? "Traveller"}</p>
                          <p className="text-xs text-muted capitalize">{tr?.type ?? "adult"} • {tr?.nationality || "Indian"}</p>
                          <p className="mt-1 text-xs text-gray-600">Passport: <strong>{tr?.passportNumber || "Pending"}</strong></p>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={addTraveller} className="grid grid-cols-1 gap-3 rounded-2xl bg-[#f8f9fc] p-4 sm:grid-cols-4">
                    <input
                      required
                      value={newTraveller.fullName}
                      onChange={(e) => setNewTraveller({ ...newTraveller, fullName: e.target.value })}
                      placeholder="Full name"
                      className="rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                    <select
                      value={newTraveller.type}
                      onChange={(e) => setNewTraveller({ ...newTraveller, type: e.target.value })}
                      className="rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-xs outline-none focus:border-primary"
                    >
                      <option value="adult">Adult</option>
                      <option value="child">Child</option>
                      <option value="infant">Infant</option>
                      <option value="senior">Senior</option>
                    </select>
                    <input
                      value={newTraveller.passportNumber}
                      onChange={(e) => setNewTraveller({ ...newTraveller, passportNumber: e.target.value })}
                      placeholder="Passport number"
                      className="rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                    <button type="submit" className="btn-primary min-h-[38px] px-4 py-2 text-xs">
                      + Add Traveller
                    </button>
                  </form>
                </div>
              )}

              {detailTab === "flights" && (
                <div className="space-y-3">
                  {(selected.flights || []).length === 0 ? (
                    <p className="text-sm text-muted">No flight tickets attached yet.</p>
                  ) : (
                    selected.flights.map((f: any, i: number) => (
                      <div key={i} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eceef4] p-4">
                        <div>
                          <p className="font-bold text-navy">{f.airline} ({f.flightNumber})</p>
                          <p className="text-xs text-muted">{f.from} → {f.to} • PNR: <strong>{f.pnr}</strong></p>
                          <p className="text-xs text-gray-600">{f.departureAt} → {f.arrivalAt}</p>
                        </div>
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">{f.status}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "transfer" && (
                <div className="space-y-3">
                  {(selected.transfers || []).length === 0 ? (
                    <p className="text-sm text-muted">Transfers will be updated 48h prior to departure.</p>
                  ) : (
                    selected.transfers.map((tr: any, i: number) => (
                      <div key={i} className="rounded-xl border border-[#eceef4] p-4 text-sm">
                        <p className="font-bold text-navy">{tr.title}</p>
                        <p className="text-xs text-muted">{tr.vehicleType} • {tr.pickupLocation} → {tr.dropLocation}</p>
                        <p className="mt-1 text-xs text-gray-600">Driver: {tr.driverName} ({tr.driverPhone})</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "visa" && (
                <div className="space-y-3">
                  {(selected.visaItems || []).map((v: any, i: number) => (
                    <div key={i} className="flex items-center justify-between rounded-xl border border-[#eceef4] p-4">
                      <div>
                        <p className="font-bold text-navy">{v.country} Visa — {v.applicantName}</p>
                      </div>
                      <span className="rounded-full bg-peach px-3 py-1 text-xs font-bold text-primary">{v.status}</span>
                    </div>
                  ))}
                </div>
              )}

              {detailTab === "insurance" && (
                <div className="space-y-3">
                  {(selected.insuranceItems || []).length === 0 ? (
                    <p className="text-sm text-muted">No insurance policy linked yet.</p>
                  ) : (
                    selected.insuranceItems.map((ins: any, i: number) => (
                      <div key={i} className="flex items-center justify-between rounded-xl border border-[#eceef4] p-4">
                        <div>
                          <p className="font-bold text-navy">{ins.provider}</p>
                          <p className="text-xs text-muted">Policy #{ins.policyNumber} • Coverage: {ins.coverageAmount}</p>
                        </div>
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">{ins.status}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "communication" && (
                <div className="space-y-4">
                  <div className="max-h-72 space-y-3 overflow-y-auto rounded-2xl bg-[#f8f9fc] p-4">
                    {messages.map((m, i) => (
                      <div key={i} className={`flex flex-col ${m.senderRole === "customer" ? "items-end" : "items-start"}`}>
                        <div className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${m.senderRole === "customer" ? "bg-primary text-white" : "bg-white text-navy shadow-sm"}`}>
                          <p className="text-[10px] font-bold opacity-75">{m.senderName}</p>
                          <p>{m.message}</p>
                        </div>
                        <span className="mt-1 text-[10px] text-muted">{m.createdAt}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                      placeholder="Write a message to your travel expert..."
                      className="flex-1 rounded-full border border-[#e3e6ee] px-4 py-2.5 text-sm outline-none focus:border-primary"
                    />
                    <button onClick={sendMessage} aria-label="Send message" className="btn-primary px-5">
                      <FontAwesomeIcon icon={faPaperPlane} className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {detailTab === "notes" && (
                <div className="space-y-4">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addNote()}
                      placeholder="Add a personal or shared trip note..."
                      className="flex-1 rounded-full border border-[#e3e6ee] px-4 py-2.5 text-sm outline-none focus:border-primary"
                    />
                    <button type="button" onClick={addNote} className="btn-primary px-5 text-xs">
                      Add Note
                    </button>
                  </div>
                  <div className="space-y-3">
                    {notes.length === 0 ? (
                      <p className="text-sm text-muted">No notes added yet.</p>
                    ) : (
                      notes.map((n: any, i: number) => (
                        <div key={i} className="rounded-xl bg-peach/40 p-4 text-sm text-navy">
                          <p>{n?.content ?? ""}</p>
                          <p className="mt-1 text-[11px] text-muted">— {n?.authorName ?? "Guest"} ({n?.createdAt ?? "Today"})</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
