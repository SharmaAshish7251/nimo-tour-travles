"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faWandMagicSparkles,
  faPaperPlane,
  faRotateRight,
  faArrowRight,
  faEnvelope,
  faDownload,
  faHotel,
  faListCheck,
  faWallet,
  faStar,
  faUsers,
  faCircleCheck,
  faXmark,
  faComments,
  faMapLocationDot,
  faArrowUpRightFromSquare,
} from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { useApp } from "@/components/AppProvider";
import { InlineQuoteCard } from "@/components/InlineQuoteCard";
import { formatPrice } from "@/lib/utils";
import {
  clearAdvisorState,
  createAdvisorSessionId,
  loadSavedAdvisorState,
  saveAdvisorState,
  type AdvisorContactDTO,
  type AdvisorPlanDTO,
  type ChatMessageDTO,
} from "@/components/advisorTypes";

const STARTER_PROMPTS = [
  "Plan a romantic Bali honeymoon",
  "Dubai family holiday packages",
  "Compare Bali vs Dubai",
  "Show popular beach packages",
];

function initialGreeting(): ChatMessageDTO {
  return {
    id: "ws-greet",
    role: "assistant",
    content:
      "Welcome to NIMO AI Tour Advisor! Ask me about any NIMO-Travels package, destination, budget, FAQ, or custom trip — I answer strictly from our live catalog.",
    chips: STARTER_PROMPTS,
  };
}

export function AdvisorWorkspace() {
  const { user, currency, showToast } = useApp();

  const [sessionId, setSessionId] = useState<string>(() => createAdvisorSessionId());
  const [messages, setMessages] = useState<ChatMessageDTO[]>([initialGreeting()]);
  const [plan, setPlan] = useState<AdvisorPlanDTO | null>(null);
  const [contact, setContact] = useState<AdvisorContactDTO | null>(null);
  const [adults, setAdults] = useState(2);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const [rightTab, setRightTab] = useState<"itinerary" | "budget" | "hotels">("itinerary");
  const [mobilePane, setMobilePane] = useState<"chat" | "plan">("chat");

  // Email My Plan modal
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [planEmail, setPlanEmail] = useState("");
  const [planName, setPlanName] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);

  // Request Custom Quote modal
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [qName, setQName] = useState("");
  const [qEmail, setQEmail] = useState("");
  const [qPhone, setQPhone] = useState("");
  const [qDest, setQDest] = useState("");
  const [qDates, setQDates] = useState("");
  const [qNights, setQNights] = useState(5);
  const [qAdults, setQAdults] = useState(2);
  const [qChildren, setQChildren] = useState(0);
  const [qBudget, setQBudget] = useState("");
  const [qNotes, setQNotes] = useState("");
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [quoteSuccessRef, setQuoteSuccessRef] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  // Hydrate conversation carried over from the floating drawer
  useEffect(() => {
    const saved = loadSavedAdvisorState();
    if (saved && saved.messages.length > 0) {
      if (saved.sessionId) setSessionId(saved.sessionId);
      setMessages(saved.messages);
      if (saved.plan) setPlan(saved.plan);
      if (saved.contact) setContact(saved.contact);
    }
  }, []);

  useEffect(() => {
    if (user?.name) {
      if (!qName) setQName(user.name);
      if (!planName) setPlanName(user.name);
    }
    if (user?.email) {
      if (!qEmail) setQEmail(user.email);
      if (!planEmail) setPlanEmail(user.email);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    saveAdvisorState({ sessionId, messages, plan, contact });
  }, [sessionId, messages, plan, contact]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEmailModalOpen(false);
        setQuoteModalOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const sendMessage = async (textRaw: string) => {
    const text = textRaw.trim();
    if (!text || sending) return;
    if (/^request custom quote$/i.test(text)) {
      setQDest(plan?.destination || "");
      setQuoteSuccessRef(null);
      setQuoteModalOpen(true);
      return;
    }

    const userMsg: ChatMessageDTO = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/advisor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          source: "advisor-page",
          message: text,
          history: nextHistory
            .filter((m) => m.id !== "ws-greet")
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
          adults,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            content: String(data?.error || "Could not process your request right now."),
          },
        ]);
        return;
      }

      if (data?.plan) {
        setPlan(data.plan);
        setQDest(String(data.plan.destination || ""));
        setQNights(Math.max(1, Number(data.plan.nights) || 5));
      }
      if (data?.contact) setContact(data.contact);
      if (data?.requestedDestination) setQDest(String(data.requestedDestination));

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: String(data?.reply || "Here is what I found in our live catalog."),
          inScope: data?.inScope !== false,
          notFoundInCatalog: Boolean(data?.notFoundInCatalog),
          requestedDestination: String(data?.requestedDestination || ""),
          action: data?.action === "open_quote" ? "open_quote" : undefined,
          packages: Array.isArray(data?.packages) ? data.packages : [],
          comparePackages: Array.isArray(data?.comparePackages) ? data.comparePackages : [],
          faqs: Array.isArray(data?.faqs) ? data.faqs : [],
          chips: Array.isArray(data?.followUpChips) ? data.followUpChips : STARTER_PROMPTS,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: "Network error. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleReset = () => {
    clearAdvisorState();
    setSessionId(createAdvisorSessionId());
    setMessages([initialGreeting()]);
    setPlan(null);
    setMobilePane("chat");
  };

  const handleDownloadPdf = () => {
    if (!plan) return;
    try {
      const doc = new jsPDF();
      doc.setFillColor(11, 16, 38);
      doc.rect(0, 0, 210, 32, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.text("NIMO-Travels", 14, 16);
      doc.setFontSize(10);
      doc.setTextColor(235, 102, 43);
      doc.text("AI TOUR ADVISOR — TRIP OUTLINE", 14, 24);

      doc.setTextColor(11, 16, 38);
      doc.setFontSize(15);
      doc.text(plan.title, 14, 46);
      doc.setFontSize(10);
      doc.setTextColor(90, 98, 118);
      doc.text(
        `${plan.destination} | ${plan.nights}N / ${plan.days}D | ${plan.travelersLabel} | Est. ${formatPrice(
          plan.estimatedTotalINR,
          currency
        )}`,
        14,
        54
      );

      let y = 66;
      doc.setTextColor(11, 16, 38);
      doc.setFontSize(12);
      doc.text("Day-by-Day Itinerary", 14, y);
      y += 8;

      for (const d of plan.itineraryDays) {
        if (y > 265) {
          doc.addPage();
          y = 20;
        }
        doc.setFontSize(11);
        doc.setTextColor(235, 102, 43);
        doc.text(`Day ${d.day}: ${d.title}`, 14, y);
        y += 6;
        doc.setFontSize(9.5);
        doc.setTextColor(65, 72, 92);
        const lines = doc.splitTextToSize(String(d.summary ?? ""), 182);
        doc.text(lines, 14, y);
        y += lines.length * 5 + 5;
      }

      doc.save(`${plan.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-plan.pdf`);
      showToast("PDF itinerary downloaded!");
    } catch {
      showToast("Could not generate PDF right now.", "error");
    }
  };

  const handleEmailPlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!plan || sendingEmail) return;
    setSendingEmail(true);
    try {
      const res = await fetch("/api/advisor/email-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: planEmail,
          name: planName || "Traveler",
          planTitle: plan.title,
          destination: plan.destination,
          estimatedBudget: formatPrice(plan.estimatedTotalINR, currency),
          travelersLabel: plan.travelersLabel,
          days: plan.itineraryDays.map((d) => ({
            day: Number(d.day) || 1,
            title: String(d.title ?? ""),
            summary: String(d.summary ?? ""),
          })),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(String(d?.error || "Failed to send plan email."), "error");
        return;
      }
      setEmailModalOpen(false);
      showToast(String(d?.message || "Trip plan emailed!"));
    } catch {
      showToast("Network error emailing plan.", "error");
    } finally {
      setSendingEmail(false);
    }
  };

  const handleQuoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingQuote) return;
    setSubmittingQuote(true);
    try {
      const chatSummary = messages
        .slice(-8)
        .map((m) => `${m.role === "user" ? "Customer" : "Advisor"}: ${m.content}`)
        .join("\n");

      const res = await fetch("/api/advisor/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: qName,
          customerEmail: qEmail,
          customerPhone: qPhone,
          destination: qDest || plan?.destination || "International Holiday",
          travelDates: qDates,
          nights: qNights,
          adults: qAdults,
          children: qChildren,
          budgetText: qBudget || (plan ? formatPrice(plan.estimatedTotalINR, currency) : ""),
          notes: qNotes,
          packageTitle: plan?.title || "",
          chatSummary,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(String(d?.error || "Could not submit quote request."), "error");
        return;
      }
      setQuoteSuccessRef(String(d?.referenceCode || "ENQ"));
      showToast(String(d?.message || "Quote request submitted!"));
    } catch {
      showToast("Network error submitting quote.", "error");
    } finally {
      setSubmittingQuote(false);
    }
  };

  const waDigits = String(contact?.whatsappNumber ?? "").replace(/[^\d]/g, "");
  const waHref =
    waDigits.length >= 8 && plan
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
          `Hi NIMO-Travels! I'd like a quote for "${plan.title}" (${plan.nights}N/${plan.days}D, ${plan.travelersLabel}, Est. ${formatPrice(plan.estimatedTotalINR, currency)}).`
        )}`
      : "";

  return (
    <div className="min-h-[calc(100vh-76px)] bg-[#f6f7fb] py-5 lg:py-6">
      <div className="container-vt">
        {/* Mobile Pane Switcher */}
        <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#e6e9f2] bg-white p-1 text-xs font-bold lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePane("chat")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl transition ${
              mobilePane === "chat" ? "bg-navy text-white" : "text-muted"
            }`}
          >
            <FontAwesomeIcon icon={faComments} className="h-3.5 w-3.5" aria-hidden="true" />
            AI Chat
          </button>
          <button
            type="button"
            onClick={() => setMobilePane("plan")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl transition ${
              mobilePane === "plan" ? "bg-navy text-white" : "text-muted"
            }`}
          >
            <FontAwesomeIcon icon={faMapLocationDot} className="h-3.5 w-3.5" aria-hidden="true" />
            Trip Plan {plan ? "•" : ""}
          </button>
        </div>

        {/* Split-Screen Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT PANEL — Conversational AI Chat */}
          <section
            className={`${
              mobilePane === "chat" ? "flex" : "hidden"
            } h-[calc(100vh-140px)] min-h-[560px] flex-col overflow-hidden rounded-3xl border border-[#e6e9f2] bg-white shadow-sm lg:col-span-6 lg:flex lg:h-[calc(100vh-124px)]`}
          >
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0f2f7] px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-peach text-primary">
                  <FontAwesomeIcon icon={faWandMagicSparkles} className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="text-sm font-extrabold text-navy">NIMO AI Tour Advisor</h1>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    Online · Live MongoDB Catalog
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e9f2] bg-[#f8f9fc] px-3 py-1.5 text-[11px] font-bold text-navy">
                  <FontAwesomeIcon icon={faUsers} className="h-3 w-3 text-primary" aria-hidden="true" />
                  <select
                    aria-label="Number of adults"
                    value={adults}
                    onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 2))}
                    className="bg-transparent outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} Adult{n === 1 ? "" : "s"}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#e6e9f2] px-3 text-[11px] font-bold text-navy transition hover:bg-[#f6f7fb]"
                >
                  <FontAwesomeIcon icon={faRotateRight} className="h-3 w-3" aria-hidden="true" />
                  New Chat
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.map((m) => (
                <div key={m.id} className={m.role === "user" ? "flex justify-end" : "space-y-3"}>
                  <div
                    className={
                      m.role === "user"
                        ? "max-w-[82%] rounded-2xl rounded-tr-sm bg-navy px-4 py-3 text-xs leading-relaxed text-white sm:text-[13px]"
                        : `max-w-[95%] rounded-2xl rounded-tl-sm border px-4 py-3 text-xs leading-relaxed sm:text-[13px] ${
                            m.inScope === false
                              ? "border-amber-200 bg-amber-50 text-amber-900"
                              : "border-[#eceef4] bg-[#f7f8fc] text-navy"
                          }`
                    }
                  >
                    <p className="whitespace-pre-line">{m.content}</p>
                  </div>

                  {/* Clickable Package Cards */}
                  {Array.isArray(m.packages) && m.packages.length > 0 && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {m.packages.map((pkg) => (
                        <div
                          key={`${m.id}-${pkg.slug}`}
                          className="overflow-hidden rounded-2xl border border-[#e6e9f2] bg-white shadow-sm transition hover:border-primary/50"
                        >
                          <img
                            src={pkg.coverImage || "/images/figma/raw_20.png"}
                            alt={pkg.title}
                            className="h-28 w-full object-cover"
                          />
                          <div className="p-3">
                            <p className="truncate text-xs font-extrabold text-navy">{pkg.title}</p>
                            <p className="mt-0.5 truncate text-[11px] text-muted">
                              {pkg.nights}N / {pkg.days}D · {pkg.destinationName}
                            </p>
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <span className="text-sm font-extrabold text-navy">
                                {formatPrice(Number(pkg.pricePerPersonBase) || 0, currency)}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void sendMessage(`Tell me details about ${pkg.title}`)}
                                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-primary px-3 text-[11px] font-bold text-white hover:bg-primary-hover"
                                >
                                  Details
                                </button>
                                <Link
                                  href={`/packages/${pkg.slug}`}
                                  aria-label={`Open ${pkg.title} page`}
                                  title="Open package page"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e3e6ee] text-muted hover:border-navy hover:text-navy"
                                >
                                  <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-2.5 w-2.5" aria-hidden="true" />
                                </Link>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Side-by-Side Compare */}
                  {Array.isArray(m.comparePackages) && m.comparePackages.length === 2 && (
                    <div className="overflow-x-auto rounded-2xl border border-[#e6e9f2] bg-white">
                      <table className="w-full text-left text-[11px]">
                        <thead className="bg-[#f8f9fc] text-navy">
                          <tr>
                            <th className="px-3 py-2">Feature</th>
                            <th className="px-3 py-2">{m.comparePackages[0].title}</th>
                            <th className="px-3 py-2">{m.comparePackages[1].title}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f2f7]">
                          <tr>
                            <td className="px-3 py-2 font-semibold text-muted">Destination</td>
                            <td className="px-3 py-2 font-semibold">{m.comparePackages[0].destinationName}</td>
                            <td className="px-3 py-2 font-semibold">{m.comparePackages[1].destinationName}</td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2 font-semibold text-muted">Duration</td>
                            <td className="px-3 py-2">{m.comparePackages[0].nights}N/{m.comparePackages[0].days}D</td>
                            <td className="px-3 py-2">{m.comparePackages[1].nights}N/{m.comparePackages[1].days}D</td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2 font-semibold text-muted">Per Person</td>
                            <td className="px-3 py-2 font-bold text-primary">
                              {formatPrice(m.comparePackages[0].pricePerPersonBase, currency)}
                            </td>
                            <td className="px-3 py-2 font-bold text-primary">
                              {formatPrice(m.comparePackages[1].pricePerPersonBase, currency)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Inline Auto-Filled Booking / Quote Form right inside chat (no modal redirect!) */}
                  {(m.notFoundInCatalog || m.action === "open_quote") && (
                    <InlineQuoteCard
                      destination={m.requestedDestination || m.packages?.[0]?.destinationName || plan?.destination || ""}
                      pkg={m.packages?.[0] || null}
                      plan={plan}
                      defaultAdults={adults}
                      recentMessages={messages}
                    />
                  )}

                  {/* Chips */}
                  {m.role === "assistant" && Array.isArray(m.chips) && m.chips.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {m.chips.map((chip) => (
                        <button
                          key={`${m.id}-${chip}`}
                          type="button"
                          onClick={() => void sendMessage(chip)}
                          className="min-h-[32px] rounded-full border border-[#dfe3ef] bg-white px-3.5 text-[11px] font-semibold text-navy transition hover:border-primary hover:bg-peach hover:text-primary"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-[#eceef4] bg-[#f7f8fc] px-4 py-2.5 text-xs text-muted">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
                  Checking live NIMO-Travels catalog...
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-center gap-2.5 border-t border-[#f0f2f7] bg-white p-4"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={800}
                placeholder="Ask about destinations, budget, packages, or FAQs..."
                aria-label="Ask NIMO AI Tour Advisor"
                className="min-h-[44px] min-w-0 flex-1 rounded-full border border-[#e3e6ee] bg-[#f8f9fc] px-5 text-xs outline-none focus:border-primary focus:bg-white sm:text-sm"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-pill transition hover:bg-primary-hover disabled:opacity-50"
              >
                <FontAwesomeIcon icon={faPaperPlane} className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </section>

          {/* RIGHT PANEL — Live Trip Plan & Budget Snapshot */}
          <section
            className={`${
              mobilePane === "plan" ? "flex" : "hidden"
            } h-[calc(100vh-140px)] min-h-[560px] flex-col overflow-hidden rounded-3xl border border-[#e6e9f2] bg-white shadow-sm lg:col-span-6 lg:flex lg:h-[calc(100vh-124px)]`}
          >
            {!plan ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-peach text-primary">
                  <FontAwesomeIcon icon={faMapLocationDot} className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-lg font-extrabold text-navy">Your Live Trip Plan Appears Here</h2>
                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted">
                  Ask about any destination, theme, or budget on the left to inspect its day-by-day itinerary, stays, and live estimate.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuoteSuccessRef(null);
                    setQuoteModalOpen(true);
                  }}
                  className="btn-primary mt-5 min-h-[42px] text-xs"
                >
                  Request a Custom Quote
                </button>
              </div>
            ) : (
              <>
                {/* Hero Banner */}
                <div className="relative h-44 shrink-0 overflow-hidden bg-navy">
                  <img
                    src={plan.coverImage || "/images/figma/raw_20.png"}
                    alt={plan.title}
                    className="h-full w-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1026]/90 via-[#0b1026]/35 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 text-white">
                    <h2 className="truncate text-lg font-extrabold sm:text-xl">{plan.title}</h2>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                      <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur">
                        {plan.travelersLabel}
                      </span>
                      <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur">
                        {plan.nights}N / {plan.days}D
                      </span>
                      <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur">
                        {formatPrice(plan.estimatedTotalINR, currency)} Est.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex shrink-0 gap-6 border-b border-[#eceef4] px-5 text-xs font-bold">
                  {(
                    [
                      { id: "itinerary", label: "Day-by-Day", icon: faListCheck },
                      { id: "budget", label: "Budget Breakdown", icon: faWallet },
                      { id: "hotels", label: "Hotels & Stays", icon: faHotel },
                    ] as const
                  ).map((t) => {
                    const active = rightTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setRightTab(t.id)}
                        className={`flex min-h-[44px] items-center gap-1.5 border-b-2 transition ${
                          active
                            ? "border-primary text-navy"
                            : "border-transparent text-muted hover:text-navy"
                        }`}
                      >
                        <FontAwesomeIcon
                          icon={t.icon}
                          className={`h-3 w-3 ${active ? "text-primary" : ""}`}
                          aria-hidden="true"
                        />
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Body */}
                <div className="flex-1 overflow-y-auto p-5">
                  {rightTab === "itinerary" && (
                    <div className="space-y-4">
                      {plan.itineraryDays.map((d) => (
                        <div key={`day-${d.day}`} className="flex gap-3">
                          <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-peach px-2.5 text-[11px] font-bold text-primary">
                            Day {d.day}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-navy">{d.title}</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted">{d.summary}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {rightTab === "budget" && (
                    <div className="space-y-2.5">
                      {plan.budgetBreakdown.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between rounded-xl border border-[#eceef4] bg-[#f8f9fc] px-4 py-3 text-xs"
                        >
                          <span className="font-medium text-gray-700">{row.label}</span>
                          <span className="font-extrabold text-navy">
                            {formatPrice(Number(row.amountINR) || 0, currency)}
                          </span>
                        </div>
                      ))}
                      <div className="mt-3 flex items-center justify-between rounded-xl bg-peach px-4 py-3 text-sm font-extrabold text-navy">
                        <span>Total Estimate ({plan.travelersLabel})</span>
                        <span className="text-primary">
                          {formatPrice(plan.estimatedTotalINR, currency)}
                        </span>
                      </div>
                    </div>
                  )}

                  {rightTab === "hotels" && (
                    <div className="space-y-3">
                      {plan.hotels.length === 0 ? (
                        <p className="text-xs text-muted">
                          Hotel options for this destination are shared in your custom quote proposal.
                        </p>
                      ) : (
                        plan.hotels.map((h) => (
                          <div
                            key={h.name}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[#eceef4] bg-[#f8f9fc] p-3.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-bold text-navy">{h.name}</p>
                              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                                <FontAwesomeIcon icon={faStar} className="h-2.5 w-2.5 text-amber-500" aria-hidden="true" />
                                {h.starRating}-Star · {h.location}
                              </p>
                            </div>
                            <span className="shrink-0 font-bold text-primary">
                              {formatPrice(h.pricePerNightBase, currency)}/night
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Sticky Bottom Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef4] bg-white px-5 py-3.5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-muted">Total Estimate</p>
                    <p className="text-lg font-extrabold text-navy">
                      {formatPrice(plan.estimatedTotalINR, currency)}{" "}
                      <span className="text-[11px] font-normal text-muted">({plan.travelersLabel})</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      aria-label="Download PDF itinerary"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] px-3.5 text-xs font-bold text-navy hover:bg-[#f6f7fb]"
                    >
                      <FontAwesomeIcon icon={faDownload} className="h-3 w-3" aria-hidden="true" />
                      PDF
                    </button>
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        <FontAwesomeIcon icon={faWhatsapp} className="h-3.5 w-3.5" aria-hidden="true" />
                        WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setEmailModalOpen(true)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] px-3.5 text-xs font-bold text-navy hover:bg-peach hover:text-primary"
                    >
                      <FontAwesomeIcon icon={faEnvelope} className="h-3 w-3" aria-hidden="true" />
                      Email Plan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQDest(plan.destination);
                        setQNights(plan.nights);
                        setQAdults(adults);
                        setQuoteSuccessRef(null);
                        setQuoteModalOpen(true);
                      }}
                      className="btn-primary min-h-[38px] text-xs"
                    >
                      Request Quote
                      <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </div>

      {/* Email My Plan Modal */}
      {emailModalOpen && plan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setEmailModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-navy">Email My Trip Plan</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setEmailModalOpen(false)}
                className="rounded-full p-1.5 text-muted hover:bg-[#f6f7fb]"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleEmailPlan} className="mt-4 space-y-3 text-xs">
              <input
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder="Your Name"
                className="min-h-[42px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
              />
              <input
                required
                type="email"
                value={planEmail}
                onChange={(e) => setPlanEmail(e.target.value)}
                placeholder="Email Address *"
                className="min-h-[42px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={sendingEmail}
                className="btn-primary min-h-[42px] w-full text-xs disabled:opacity-60"
              >
                {sendingEmail ? "Sending..." : "Send Branded Itinerary"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Full Custom Quote Modal */}
      {quoteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setQuoteModalOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-navy">Request Custom Quote</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setQuoteModalOpen(false)}
                className="rounded-full p-1.5 text-muted hover:bg-[#f6f7fb]"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {quoteSuccessRef ? (
              <div className="mt-4 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center text-xs">
                <FontAwesomeIcon icon={faCircleCheck} className="mx-auto h-10 w-10 text-emerald-600" aria-hidden="true" />
                <p className="text-sm font-extrabold text-navy">Quote Request Submitted!</p>
                <p className="text-gray-700">
                  Reference <span className="font-mono font-bold text-primary">{quoteSuccessRef}</span> is now in our team queue. A full confirmation summary has been emailed to{" "}
                  <strong>{qEmail}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setQuoteModalOpen(false)}
                  className="btn-primary min-h-[40px] text-xs"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="mt-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    value={qName}
                    onChange={(e) => setQName(e.target.value)}
                    placeholder="Full Name *"
                    className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                  <input
                    required
                    type="email"
                    value={qEmail}
                    onChange={(e) => setQEmail(e.target.value)}
                    placeholder="Email Address *"
                    className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={qPhone}
                    onChange={(e) => setQPhone(e.target.value)}
                    placeholder="Phone / WhatsApp"
                    className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                  <input
                    required
                    value={qDest}
                    onChange={(e) => setQDest(e.target.value)}
                    placeholder="Destination *"
                    className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={qDates}
                    onChange={(e) => setQDates(e.target.value)}
                    placeholder="Preferred Dates / Month"
                    className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                  <input
                    value={qBudget}
                    onChange={(e) => setQBudget(e.target.value)}
                    placeholder="Target Budget"
                    className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[10px] font-bold text-muted">Nights</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={qNights}
                      onChange={(e) => setQNights(Math.max(1, Number(e.target.value) || 5))}
                      className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-bold text-muted">Adults</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={qAdults}
                      onChange={(e) => setQAdults(Math.max(1, Number(e.target.value) || 2))}
                      className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-bold text-muted">Children</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={qChildren}
                      onChange={(e) => setQChildren(Math.max(0, Number(e.target.value) || 0))}
                      className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                    />
                  </label>
                </div>
                <textarea
                  rows={3}
                  value={qNotes}
                  onChange={(e) => setQNotes(e.target.value)}
                  placeholder="Special requests, hotel category, flights..."
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={submittingQuote}
                  className="btn-primary min-h-[42px] w-full text-xs disabled:opacity-60"
                >
                  {submittingQuote ? "Submitting..." : "Raise Query & Send Confirmation Email"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
