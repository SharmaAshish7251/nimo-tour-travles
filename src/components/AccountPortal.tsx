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
  faFilePdf,
  faMap,
  faPaperPlane,
  faLock,
} from "@fortawesome/free-solid-svg-icons";
import { Price } from "@/components/Price";
import { exportDetailPdf, formatMoneyForExport } from "@/lib/exportData";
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
      { provider: "NIMOShield Global", policyNumber: "VS-991042", coverageAmount: "$100,000", status: "Active" },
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
  const { user, authLoading, openAuthModal, showToast } = useApp();
  const items = useMemo(
    () => (Array.isArray(initialItems) ? initialItems : []),
    [initialItems]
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

  if (!authLoading && !user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f8f9fc] px-4 py-16">
        <div className="card-vt w-full max-w-md p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-peach text-primary">
            <FontAwesomeIcon icon={faLock} className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-navy">
            Sign in to view {mode === "bookings" ? "My Bookings" : "My Enquiries"}
          </h1>
          <p className="mt-2 text-xs text-muted">
            Log in with the email you used while booking or submitting an enquiry to access your trips and vouchers.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button type="button" onClick={() => openAuthModal("login")} className="btn-primary flex-1 py-2.5 text-sm">
              Login
            </button>
            <button type="button" onClick={() => openAuthModal("signup")} className="btn-outline flex-1 py-2.5 text-sm">
              Sign Up
            </button>
          </div>
        </div>
      </div>
    );
  }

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
              visibleItems.map((item) => {
                const adults = Number(item?.pax?.adults) || 2;
                const children = Number(item?.pax?.children) || 0;
                const infants = Number(item?.pax?.infants) || 0;
                const seniors = Number(item?.pax?.seniorCitizens) || 0;
                const paxLabel = [
                  `${adults} Adult${adults > 1 ? "s" : ""}`,
                  children > 0 ? `${children} Child` : "",
                  infants > 0 ? `${infants} Infant` : "",
                  seniors > 0 ? `${seniors} Senior` : "",
                ]
                  .filter(Boolean)
                  .join(", ");

                const daysArr = Array.isArray(item?.itineraryDays) ? item.itineraryDays : [];
                const plannedHotels = daysArr.flatMap((d: any) =>
                  Array.isArray(d?.hotels) ? d.hotels.map((h: any) => h?.name).filter(Boolean) : []
                );
                const plannedActivities = daysArr.flatMap((d: any) =>
                  Array.isArray(d?.activities) ? d.activities.map((a: any) => a?.name).filter(Boolean) : []
                );
                const plannedCount = plannedHotels.length + plannedActivities.length;
                const msgCount = Array.isArray(item?.communication) ? item.communication.length : 0;

                const statusBadgeStyle =
                  item?.status === "converted" || item?.status === "completed"
                    ? "bg-green-50 text-green-700 border-green-200"
                    : item?.status === "quoted" || item?.status === "upcoming"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : item?.status === "cancelled"
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-amber-50 text-amber-700 border-amber-200";

                if (!authLoading && !user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f8f9fc] px-4 py-16">
        <div className="card-vt w-full max-w-md p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-peach text-primary">
            <FontAwesomeIcon icon={faLock} className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-navy">
            Sign in to view {mode === "bookings" ? "My Bookings" : "My Enquiries"}
          </h1>
          <p className="mt-2 text-xs text-muted">
            Log in with the email you used while booking or submitting an enquiry to access your trips and vouchers.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button type="button" onClick={() => openAuthModal("login")} className="btn-primary flex-1 py-2.5 text-sm">
              Login
            </button>
            <button type="button" onClick={() => openAuthModal("signup")} className="btn-outline flex-1 py-2.5 text-sm">
              Sign Up
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
                  <div key={item._id || item.referenceCode} className="card-vt grid grid-cols-1 overflow-hidden md:grid-cols-12">
                    <div className="md:col-span-4">
                      <img
                        src={item.coverImage || "/images/figma/raw_20.png"}
                        alt={item.title || "Trip"}
                        className="h-52 w-full object-cover md:h-full md:max-h-[340px]"
                      />
                    </div>
                    <div className="flex min-w-0 flex-col justify-between p-5 sm:p-6 md:col-span-8">
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-primary">
                                {item.referenceCode}
                              </p>
                              <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeStyle}`}>
                                {item.status || "pending"}
                              </span>
                              {item.source && (
                                <span className="rounded-full bg-[#f1f3f8] px-2.5 py-0.5 text-[10px] font-semibold capitalize text-gray-600">
                                  {String(item.source).replace(/_/g, " ")}
                                </span>
                              )}
                            </div>
                            <h2 className="mt-1 text-xl font-bold text-navy">{item.title || "Untitled Trip"}</h2>
                            {(item.subtitle || item.destination) && (
                              <p className="text-xs text-muted">{item.subtitle || item.destination}</p>
                            )}
                          </div>
                          <span className="shrink-0 rounded-full bg-peach px-3 py-1 text-xs font-bold text-primary">
                            {item.nights ?? 4}N/{item.days ?? 5}D
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-gray-600">
                          <span className="inline-flex items-center gap-1.5">
                            <FontAwesomeIcon icon={faLocationDot} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                            {item.routeSummary || item.destination || "Flexible Destination"}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <FontAwesomeIcon icon={faCalendarDays} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                            {item.startDate || "Flexible"} to {item.endDate || "Flexible"}
                          </span>
                        </div>

                        {/* Request Details Summary Grid */}
                        <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-[#eceef4] bg-[#f8f9fc] p-3.5 text-xs sm:grid-cols-4">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Travellers</p>
                            <p className="mt-0.5 truncate font-semibold text-navy">{paxLabel}</p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Assigned Expert</p>
                            <p className="mt-0.5 truncate font-semibold text-navy">{item.assignedAgentName || "Priya Mehta"}</p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                              {mode === "bookings" ? "Payment Status" : "Plan Items"}
                            </p>
                            <p className="mt-0.5 truncate font-semibold capitalize text-navy">
                              {mode === "bookings"
                                ? item.paymentStatus || "Confirmed"
                                : plannedCount > 0
                                ? `${plannedHotels.length} Hotel, ${plannedActivities.length} Act.`
                                : `${daysArr.length || item.days || 0} Day Plan`}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Updates</p>
                            <p className="mt-0.5 truncate font-semibold text-navy">
                              {msgCount} {msgCount === 1 ? "message" : "messages"}
                            </p>
                          </div>
                        </div>

                        {/* Customer Request Message / Notes */}
                        {item.message && (
                          <div className="mt-3 rounded-xl border border-primary/15 bg-peach/35 px-3.5 py-2.5 text-xs">
                            <span className="text-[10px] font-bold uppercase tracking-wide text-primary">Request Note: </span>
                            <span className="text-gray-700">{item.message}</span>
                          </div>
                        )}

                        {/* Selected Hotels / Activities preview pills */}
                        {(plannedHotels.length > 0 || plannedActivities.length > 0) && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {plannedHotels.slice(0, 2).map((h: string, hi: number) => (
                              <span key={`h-${hi}`} className="rounded-full border border-[#e3e6ee] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-navy">
                                Hotel: {h}
                              </span>
                            ))}
                            {plannedActivities.slice(0, 2).map((a: string, ai: number) => (
                              <span key={`a-${ai}`} className="rounded-full border border-[#e3e6ee] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-navy">
                                Activity: {a}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f2f7] pt-4">
                        <div>
                          <span className="text-[11px] text-muted">{mode === "bookings" ? "Total Paid" : "Estimated Quote"}</span>
                          <p className="text-lg font-extrabold text-navy">
                            {(Number(item.totalPriceBase || item.quotedPriceBase) || 0) > 0 ? (
                              <Price amount={Number(item.totalPriceBase || item.quotedPriceBase) || 0} />
                            ) : (
                              <span className="text-sm font-bold text-muted">Pending Quote</span>
                            )}
                          </p>
                        </div>
                        <button onClick={() => openDetail(item)} className="btn-primary min-h-[40px] px-6 py-2 text-xs">
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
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
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportDetailPdf({
                      docTitle: mode === "bookings" ? "Trip Booking Voucher" : "Custom Trip Enquiry Summary",
                      referenceCode: selected.referenceCode || "NIMO",
                      statusLabel: String(selected.status || "confirmed"),
                      fileName: `nimo-${selected.referenceCode || "voucher"}`,
                      sections: [
                        {
                          heading: "Trip Summary",
                          rows: [
                            ["Title", selected.title || "Holiday Package"],
                            ["Route", selected.routeSummary || selected.subtitle || "Custom Route"],
                            ["Travel Dates", `${selected.startDate || "Flexible"} to ${selected.endDate || "Flexible"}`],
                            ["Duration", `${selected.nights ?? 4} Nights / ${selected.days ?? 5} Days`],
                            ["Travellers", `${selected.pax?.adults ?? 2} Adults, ${selected.pax?.children ?? 0} Children`],
                          ],
                        },
                        {
                          heading: "Pricing & Status",
                          rows: [
                            [
                              mode === "bookings" ? "Total Amount" : "Estimated Quote",
                              formatMoneyForExport(Number(selected.totalPriceBase || selected.quotedPriceBase) || 0, "INR"),
                            ],
                            ["Status", String(selected.status || "pending").toUpperCase()],
                            ["Support", "info@nimotravels.com | +91 12345 78901"],
                          ],
                        },
                      ],
                    })
                  }
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-red-200 bg-white px-3.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white"
                >
                  <FontAwesomeIcon icon={faFilePdf} className="h-3.5 w-3.5" aria-hidden="true" />
                  Voucher PDF
                </button>
                <span className="rounded-full bg-navy px-4 py-1.5 text-xs font-bold uppercase text-white">
                  {selected.status}
                </span>
              </div>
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
                <div className="space-y-4 text-sm text-gray-700">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f8f9fc] p-4">
                    <div>
                      <p className="font-bold text-navy">{selected.nights ?? 4} Nights / {selected.days ?? 5} Days — {selected.subtitle || selected.routeSummary}</p>
                      <p className="text-xs text-muted">Travel dates: {selected.startDate || "Flexible"} to {selected.endDate || "Flexible"}</p>
                    </div>
                    {selected.message && (
                      <span className="rounded-full bg-peach px-3 py-1 text-[11px] font-semibold text-primary">
                        Request attached
                      </span>
                    )}
                  </div>
                  {selected.message && (
                    <div className="rounded-xl border border-primary/15 bg-peach/30 p-3.5 text-xs">
                      <p className="font-bold uppercase tracking-wide text-primary">Your Request Notes</p>
                      <p className="mt-1 text-gray-700">{selected.message}</p>
                    </div>
                  )}
                  {Array.isArray(selected.itineraryDays) && selected.itineraryDays.length > 0 ? (
                    <div className="space-y-3">
                      {selected.itineraryDays.map((day: any, idx: number) => (
                        <div key={idx} className="rounded-2xl border border-[#eceef4] p-4">
                          <div className="flex items-center gap-2.5">
                            <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-white">
                              Day {day?.dayNumber ?? idx + 1}
                            </span>
                            <p className="text-sm font-bold text-navy">{day?.title || day?.cityName || day?.city || "Planned Day"}</p>
                          </div>
                          {day?.summary && <p className="mt-1.5 text-xs text-gray-600">{day.summary}</p>}
                          <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                            {(day?.hotels ?? []).map((h: any, hi: number) => (
                              <span key={`dh-${hi}`} className="rounded-lg bg-peach/60 px-2.5 py-1 font-semibold text-navy">Hotel: {h?.name}</span>
                            ))}
                            {(day?.activities ?? []).map((a: any, ai: number) => (
                              <span key={`da-${ai}`} className="rounded-lg bg-lavender px-2.5 py-1 font-semibold text-navy">Activity: {a?.name}</span>
                            ))}
                            {(day?.transfers ?? []).map((t: any, ti: number) => (
                              <span key={`dt-${ti}`} className="rounded-lg bg-[#f3f5fa] px-2.5 py-1 font-semibold text-navy">Transfer: {t?.title}</span>
                            ))}
                            {(day?.items ?? []).map((it: any, ii: number) => (
                              <span key={`di-${ii}`} className="rounded-lg bg-[#f3f5fa] px-2.5 py-1 font-semibold text-navy">{it?.title}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">Day-by-day itinerary details will be shared by your travel expert shortly.</p>
                  )}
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
