"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPhone,
  faEnvelope,
  faComments,
  faBuilding,
  faCity,
  faLandmark,
  faHotel,
  faLocationDot,
  faArrowRight,
  faClock,
  faCircleCheck,
  faShieldHalved,
  faUserTie,
  faPaperPlane,
  faSpinner,
  faArrowUpRightFromSquare,
} from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { useApp } from "@/components/AppProvider";
import { useWhatsAppNumber } from "@/lib/useWhatsAppNumber";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { useLivePageConfig } from "@/lib/useLivePageConfig";
import type { PageConfigDTO, PageSectionConfig } from "@/lib/pageDefaults";

const OFFICE_ICONS = [faBuilding, faCity, faLandmark, faHotel];

const TOPICS = [
  "Holiday Package",
  "Custom Multi-City Trip",
  "Visa & Flights",
  "Group / Corporate",
  "Existing Booking Support",
];

const DEFAULT_OFFICES = [
  {
    city: "Delhi",
    address: "Building No. 223, Patparganj Industrial Area, New Delhi - 110092 (India)",
    email: "info@nimotravels.com",
    phone: "+91 12345 78901",
  },
  {
    city: "Bangalore",
    address: "No. 401, 2nd Floor, Prabhat Complex, Opp Bhumika Theater, K G Road, Bangalore - 560009",
    email: "info@nimotravels.com",
    phone: "+91 12345 78901",
  },
  {
    city: "Mumbai",
    address: "Andheri West, Link Road Business Hub, Mumbai - 400053",
    email: "info@nimotravels.com",
    phone: "+91 12345 78901",
  },
  {
    city: "Noida",
    address: "H - 173, Sector -63 Noida, Uttar Pradesh, Near Electronic City Metro - 201301",
    email: "info@nimotravels.com",
    phone: "+91 12345 78901",
  },
];

export function ContactClient({ pageConfig }: { pageConfig?: PageConfigDTO }) {
  const { showToast, openEnquiry } = useApp();
  const waNumber = useWhatsAppNumber();
  const { orderedSections } = useLivePageConfig("contact", pageConfig);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    topic: TOPICS[0],
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSubmittedRef(null);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "contact",
          customerName: form.name,
          customerEmail: form.email,
          customerPhone: form.phone,
          title: `${form.topic} — ${form.name}`,
          message: form.message,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Request failed");
      const refCode = data?.enquiry?.referenceCode || "CONFIRMED";
      setSubmittedRef(refCode);
      showToast("Message sent! Our travel expert will reach out shortly.");
      setForm({ name: "", email: "", phone: "", topic: TOPICS[0], message: "" });
    } catch {
      showToast("Unable to send message right now. Please try again.", "error");
    } finally {
      setSending(false);
    }
  };

  const renderSection = (sec: PageSectionConfig): ReactNode => {
    const limit = Math.max(1, Math.round(Number(sec.limit) || 4));

    switch (sec.id) {
      case "contact-hero": {
        const heroPhone = String(sec.extra?.phone ?? "+91 12345 78901");
        const heroEmail = String(sec.extra?.email ?? "info@nimotravels.com");
        const chatLabel = String(sec.extra?.chatLabel ?? "Trip Support");
        const chatButton = String(sec.extra?.chatButton ?? "Start quick enquiry");
        const specialCards = [
          {
            title: "Women's Special",
            sub: "245 Tours • 1,355 Departures",
            img: sec.image || "/images/figma/raw_12.jpeg",
            href: "/packages?theme=culture",
          },
          {
            title: "Senior's Special",
            sub: "180 Tours • 960 Departures",
            img: "/images/figma/raw_1.jpeg",
            href: "/packages?theme=family",
          },
        ];

        return (
          <section
            key={sec.id}
            style={{
              background: "linear-gradient(105deg, #fff1e7 0%, #f7f3fa 55%, #ebe8f6 100%)",
            }}
            className="border-b border-[#e8eaf2] py-12 md:py-16"
          >
            <div className="container-vt grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <p className="text-xs font-medium text-[#6b6d7c]">
                  <Link href="/" className="hover:text-primary">Home</Link>
                  <span className="mx-1.5 text-[#a0a3b5]">&gt;</span>
                  <strong className="font-bold text-navy">{sec.title || "Contact Us"}</strong>
                </p>

                {sec.badge && (
                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-white/90 px-3.5 py-1 text-[11px] font-bold text-primary shadow-sm">
                    <FontAwesomeIcon icon={faClock} className="h-3 w-3" aria-hidden="true" />
                    {sec.badge}
                  </span>
                )}

                <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">
                  {sec.title || "Contact Us"}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#464b60] sm:text-base">
                  {sec.subtitle ||
                    "Reach out to us anytime, from anywhere — our destination specialists are ready to craft your next unforgettable journey."}
                </p>

                {/* 3 Executive Contact Action Cards */}
                <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <a
                    href={`tel:${heroPhone.replace(/\s+/g, "")}`}
                    className="group flex items-start gap-3 rounded-2xl border border-[#e6e9f2] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-peach text-primary transition group-hover:bg-primary group-hover:text-white">
                      <FontAwesomeIcon icon={faPhone} className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wide text-muted">Call Us</p>
                      <p className="mt-0.5 truncate text-sm font-extrabold text-navy">{heroPhone}</p>
                      <p className="mt-0.5 text-[10px] text-gray-500">Mon–Sun • 9 AM – 9 PM IST</p>
                    </div>
                  </a>

                  <a
                    href={`mailto:${heroEmail}`}
                    className="group flex items-start gap-3 rounded-2xl border border-[#e6e9f2] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-peach text-primary transition group-hover:bg-primary group-hover:text-white">
                      <FontAwesomeIcon icon={faEnvelope} className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wide text-muted">Email</p>
                      <p className="mt-0.5 truncate text-sm font-extrabold text-navy">{heroEmail}</p>
                      <p className="mt-0.5 text-[10px] text-gray-500">Avg. response under 2 hrs</p>
                    </div>
                  </a>

                  <button
                    type="button"
                    onClick={() => openEnquiry("Support")}
                    className="group flex items-start gap-3 rounded-2xl border border-[#e6e9f2] bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-peach text-primary transition group-hover:bg-primary group-hover:text-white">
                      <FontAwesomeIcon icon={faComments} className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wide text-muted">{chatLabel}</p>
                      <p className="mt-0.5 text-sm font-extrabold text-primary underline underline-offset-2">
                        {chatButton}
                      </p>
                      <p className="mt-0.5 text-[10px] text-gray-500">Dedicated travel desk</p>
                    </div>
                  </button>
                </div>

                {(() => {
                  const waHref = buildWhatsAppUrl(
                    waNumber,
                    "Hi NIMO-Travels! I'd like help planning my holiday."
                  );
                  if (!waHref) return null;
                  return (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#16a34a] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#15803d]"
                    >
                      <FontAwesomeIcon icon={faWhatsapp} className="h-4 w-4" aria-hidden="true" />
                      Chat with us on WhatsApp
                      <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" aria-hidden="true" />
                    </a>
                  );
                })()}
              </div>

              {/* Right Showcase Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
                {specialCards.slice(0, limit).map((card) => (
                  <Link
                    key={card.title}
                    href={card.href}
                    className="group relative block h-32 overflow-hidden rounded-2xl shadow-card ring-1 ring-black/5"
                  >
                    <img
                      src={card.img}
                      alt={card.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white">
                      <div>
                        <p className="text-sm font-extrabold leading-tight">{card.title}</p>
                        <p className="mt-0.5 text-[11px] text-white/80">{card.sub}</p>
                      </div>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm transition group-hover:bg-primary">
                        <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case "contact-offices": {
        const officeList: { city: string; address: string; email: string; phone: string; mapUrl?: string }[] =
          Array.isArray(sec.extra?.offices) && sec.extra.offices.length > 0
            ? sec.extra.offices
            : DEFAULT_OFFICES;
        return (
          <section key={sec.id} className="container-vt pt-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">Regional Presence</p>
                <h2 className="mt-1 text-2xl font-extrabold text-navy sm:text-3xl">
                  {sec.title || "Our Offices Within India"}
                </h2>
                {sec.subtitle && <p className="mt-1 text-sm text-muted">{sec.subtitle}</p>}
              </div>
              <span className="rounded-full bg-[#f3f5fa] px-3.5 py-1.5 text-xs font-bold text-navy">
                {officeList.slice(0, limit).length} Office Locations
              </span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-2">
              {officeList.slice(0, limit).map((o, idx) => {
                const customMap = String(o?.mapUrl ?? "").trim();
                const mapsUrl = customMap || "#";
                const isExternal = mapsUrl !== "#";
                return (
                  <article
                    key={`${o?.city ?? "office"}-${idx}`}
                    className="group flex flex-col justify-between rounded-2xl border border-[#e6e9f2] bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-card"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lavender text-navy transition group-hover:bg-peach group-hover:text-primary">
                            <FontAwesomeIcon
                              icon={OFFICE_ICONS[idx % OFFICE_ICONS.length]}
                              className="h-5 w-5"
                              aria-hidden="true"
                            />
                          </span>
                          <div>
                            <h3 className="text-base font-extrabold text-navy">{o?.city || "Office"}</h3>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                              Regional Travel Desk
                            </span>
                          </div>
                        </div>
                        <a
                          href={mapsUrl}
                          target={isExternal ? "_blank" : undefined}
                          rel={isExternal ? "noopener noreferrer" : undefined}
                          onClick={isExternal ? undefined : (e) => e.preventDefault()}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                            isExternal
                              ? "bg-[#f3f5fa] text-navy hover:bg-navy hover:text-white"
                              : "cursor-default bg-[#f3f5fa] text-muted"
                          }`}
                        >
                          Map
                          <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-2.5 w-2.5" aria-hidden="true" />
                        </a>
                      </div>

                      <div className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#4d5266]">
                        <FontAwesomeIcon icon={faLocationDot} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                        <p>{o?.address || "Address coming soon"}</p>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-2 border-t border-[#f0f2f7] pt-4 text-xs sm:grid-cols-2">
                      <a
                        href={`mailto:${o?.email || ""}`}
                        className="inline-flex items-center gap-2 truncate font-semibold text-navy hover:text-primary"
                      >
                        <FontAwesomeIcon icon={faEnvelope} className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span className="truncate">{o?.email || "—"}</span>
                      </a>
                      <a
                        href={`tel:${String(o?.phone || "").replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-2 font-semibold text-navy hover:text-primary"
                      >
                        <FontAwesomeIcon icon={faPhone} className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span>{o?.phone || "—"}</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      }

      case "contact-form":
        return (
          <section key={sec.id} className="container-vt pt-16">
            <div className="overflow-hidden rounded-3xl border border-[#e6e9f2] bg-white shadow-card">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Dark Navy Executive Trust Sidebar */}
                <div className="flex flex-col justify-between bg-navy p-8 text-white sm:p-10 lg:col-span-5">
                  <div>
                    <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary">
                      Direct Concierge Desk
                    </span>
                    <h2 className="mt-4 text-2xl font-extrabold leading-tight sm:text-3xl">
                      {sec.title || "Get In Touch. We Would Love To Hear From You!"}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-white/75">
                      {sec.subtitle ||
                        "Share your travel dates, destination ideas, or questions. A dedicated specialist will prepare a tailored response."}
                    </p>

                    <div className="mt-8 space-y-4 text-xs">
                      {[
                        {
                          icon: faUserTie,
                          title: "Dedicated Travel Specialist",
                          desc: "One point of contact from planning through your return flight.",
                        },
                        {
                          icon: faClock,
                          title: "Fast Proposal Turnaround",
                          desc: "Receive custom day-by-day quotes within 2–4 business hours.",
                        },
                        {
                          icon: faShieldHalved,
                          title: "Transparent Pricing",
                          desc: "Verified hotels, clear inclusions, and zero surprise fees.",
                        },
                      ].map((item) => (
                        <div key={item.title} className="flex items-start gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-primary">
                            <FontAwesomeIcon icon={item.icon} className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="font-bold text-white">{item.title}</p>
                            <p className="mt-0.5 text-white/65">{item.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="mt-8 border-t border-white/10 pt-4 text-[11px] text-white/55">
                    Your details are kept strictly confidential and used solely for your holiday inquiry.
                  </p>
                </div>

                {/* Spacious Form Panel */}
                <form onSubmit={handleSubmit} className="space-y-5 p-8 sm:p-10 lg:col-span-7">
                  {submittedRef && (
                    <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-xs text-green-800">
                      <FontAwesomeIcon icon={faCircleCheck} className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
                      <div>
                        <p className="font-bold">Thank you — your message has been received!</p>
                        <p className="mt-0.5">
                          Reference: <strong className="font-mono">{submittedRef}</strong>. Our travel advisor will contact you shortly.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Inquiry Topic Selector */}
                  <div>
                    <p className="mb-2 text-xs font-bold text-navy">How can we help you?</p>
                    <div className="flex flex-wrap gap-2">
                      {TOPICS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setForm({ ...form, topic: t })}
                          className={`min-h-[34px] rounded-full border px-3.5 py-1 text-[11px] font-bold transition ${
                            form.topic === t
                              ? "border-primary bg-primary text-white shadow-sm"
                              : "border-[#e3e6ee] bg-[#fafbfe] text-navy hover:border-primary/40 hover:bg-peach/40"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ct-name" className="mb-1.5 block text-xs font-bold text-navy">
                        Full Name <span className="text-primary">*</span>
                      </label>
                      <input
                        id="ct-name"
                        required
                        placeholder="e.g. Ashish Sharma"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#dce0ea] bg-[#fafbfe] px-3.5 py-2.5 text-sm text-navy outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="ct-email" className="mb-1.5 block text-xs font-bold text-navy">
                        Email Address <span className="text-primary">*</span>
                      </label>
                      <input
                        id="ct-email"
                        required
                        type="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="min-h-[44px] w-full rounded-xl border border-[#dce0ea] bg-[#fafbfe] px-3.5 py-2.5 text-sm text-navy outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ct-phone" className="mb-1.5 block text-xs font-bold text-navy">
                      Contact Number
                    </label>
                    <input
                      id="ct-phone"
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="min-h-[44px] w-full rounded-xl border border-[#dce0ea] bg-[#fafbfe] px-3.5 py-2.5 text-sm text-navy outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="ct-message" className="mb-1.5 block text-xs font-bold text-navy">
                      Trip Details / Message <span className="text-primary">*</span>
                    </label>
                    <textarea
                      id="ct-message"
                      required
                      rows={4}
                      placeholder="Tell us your preferred destination, approximate dates, number of travelers, or question..."
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className="w-full rounded-xl border border-[#dce0ea] bg-[#fafbfe] px-3.5 py-2.5 text-sm text-navy outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={sending}
                      className="btn-primary min-h-[46px] px-8 text-sm disabled:opacity-60"
                    >
                      <FontAwesomeIcon
                        icon={sending ? faSpinner : faPaperPlane}
                        className={`h-3.5 w-3.5 ${sending ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      {sending ? "Sending Message..." : sec.ctaText || "Send Inquiry"}
                    </button>
                    <Link href="/plan-trip" className="text-xs font-bold text-navy hover:text-primary hover:underline">
                      Or build your own itinerary →
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <div className="bg-white pb-20">{orderedSections.map((sec) => renderSection(sec))}</div>;
}
