"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faWandMagicSparkles,
  faPaperPlane,
  faXmark,
  faUpRightAndDownLeftFromCenter,
  faRotateRight,
  faArrowRight,
  faCircleCheck,
  faEnvelopeOpenText,
  faComments,
  faArrowUpRightFromSquare,
} from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { useApp } from "@/components/AppProvider";
import { InlineQuoteCard } from "@/components/InlineQuoteCard";
import { useWhatsAppNumber } from "@/lib/useWhatsAppNumber";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatPrice } from "@/lib/utils";
import {
  clearAdvisorState,
  createAdvisorSessionId,
  loadSavedAdvisorState,
  saveAdvisorState,
  type AdvisorContactDTO,
  type AdvisorPackageDTO,
  type AdvisorPlanDTO,
  type ChatMessageDTO,
} from "@/components/advisorTypes";

interface Props {
  open: boolean;
  initialTab?: "chat" | "quote";
  initialDestination?: string;
  onClose: () => void;
}

const DEFAULT_CHIPS = [
  "Bali honeymoon packages",
  "Dubai family tour",
  "Compare Bali vs Dubai",
  "Request Custom Quote",
];

function buildGreetingMessage(pathname: string): ChatMessageDTO {
  const pkgMatch = pathname?.match(/^\/packages\/([^/?#]+)/);
  if (pkgMatch?.[1]) {
    const niceName = decodeURIComponent(pkgMatch[1]).replace(/[-_]+/g, " ");
    return {
      id: "greet-pkg",
      role: "assistant",
      content: `Questions about "${niceName}"? Ask me about pricing, itinerary, or other packages in our catalog.`,
      chips: [`Tell me about ${niceName}`, "Show similar packages", "Request Custom Quote"],
    };
  }
  return {
    id: "greet-home",
    role: "assistant",
    content:
      "Hi! I'm NIMO AI Tour Advisor. Ask me about our packages, destinations, pricing, FAQs, or custom trip quotes.",
    chips: DEFAULT_CHIPS,
  };
}

export function AdvisorDrawer({
  open,
  initialTab = "chat",
  initialDestination = "",
  onClose,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, currency, showToast } = useApp();
  const fallbackWaNumber = useWhatsAppNumber();

  const [tab, setTab] = useState<"chat" | "quote">(initialTab);
  const [sessionId, setSessionId] = useState<string>(() => createAdvisorSessionId());
  const [messages, setMessages] = useState<ChatMessageDTO[]>([buildGreetingMessage(pathname || "/")]);
  const [plan, setPlan] = useState<AdvisorPlanDTO | null>(null);
  const [activePackage, setActivePackage] = useState<AdvisorPackageDTO | null>(null);
  const [contact, setContact] = useState<AdvisorContactDTO | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Merged Quick Enquiry / Custom Quote Form State
  const [qName, setQName] = useState("");
  const [qEmail, setQEmail] = useState("");
  const [qPhone, setQPhone] = useState("");
  const [qDest, setQDest] = useState(initialDestination);
  const [qDates, setQDates] = useState("");
  const [qNights, setQNights] = useState(5);
  const [qAdults, setQAdults] = useState(2);
  const [qChildren, setQChildren] = useState(0);
  const [qBudget, setQBudget] = useState("");
  const [qNotes, setQNotes] = useState("");
  const [qSubmitting, setQSubmitting] = useState(false);
  const [qDoneRef, setQDoneRef] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  // Hydrate saved state on mount
  useEffect(() => {
    const saved = loadSavedAdvisorState();
    if (saved && saved.messages.length > 0) {
      if (saved.sessionId) setSessionId(saved.sessionId);
      setMessages(saved.messages);
      setPlan(saved.plan);
      setContact(saved.contact);
    }
  }, []);

  // Sync incoming open tab & destination (e.g. when page calls openEnquiry("Bali"))
  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    if (initialDestination) setQDest(initialDestination);
    if (user?.name && !qName) setQName(user.name);
    if (user?.email && !qEmail) setQEmail(user.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab, initialDestination, user]);

  // Persist conversation so expanding to /advisor preserves everything
  useEffect(() => {
    saveAdvisorState({ sessionId, messages, plan, contact });
  }, [sessionId, messages, plan, contact]);

  useEffect(() => {
    if (!open || tab !== "chat") return;
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, tab, sending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const sendMessage = async (textRaw: string, clickedPkg?: AdvisorPackageDTO | null) => {
    const text = textRaw.trim();
    if (!text || sending) return;
    if (/^request custom quote$/i.test(text)) {
      setTab("quote");
      return;
    }

    const effectivePkg = clickedPkg ?? activePackage;
    if (clickedPkg) setActivePackage(clickedPkg);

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
      const pkgMatch = pathname?.match(/^\/packages\/([^/?#]+)/);
      const res = await fetch("/api/advisor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          source: "drawer",
          message: text,
          history: nextHistory
            .filter((m) => m.id !== "greet-home" && m.id !== "greet-pkg")
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
          pageContext: {
            path: pathname || "/",
            packageSlug: pkgMatch?.[1] ? decodeURIComponent(pkgMatch[1]) : undefined,
          },
          selectedPackageSlug: effectivePkg?.slug || undefined,
          adults: qAdults,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: String(data?.error || "Could not get a response right now. Please try again."),
          },
        ]);
        return;
      }

      if (data?.plan) {
        setPlan(data.plan);
        if (data.plan.destination) setQDest(String(data.plan.destination));
        if (data.plan.nights) setQNights(Math.max(1, Number(data.plan.nights) || 5));
        if (data.plan.estimatedTotalINR) {
          setQBudget(formatPrice(Number(data.plan.estimatedTotalINR) || 0, currency));
        }
      }
      if (data?.contact) setContact(data.contact);
      if (data?.requestedDestination) setQDest(String(data.requestedDestination));
      if (Array.isArray(data?.packages) && data.packages[0]) {
        const p0 = data.packages[0];
        if (data.packages.length === 1) setActivePackage(p0);
        if (p0?.destinationName) setQDest(String(p0.destinationName));
        if (p0?.nights) setQNights(Math.max(1, Number(p0.nights) || 5));
        if (Number(p0?.pricePerPersonBase) > 0) {
          setQBudget(formatPrice(Number(p0.pricePerPersonBase) * Math.max(1, qAdults), currency));
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: String(data?.reply || "Here is what I found."),
          inScope: data?.inScope !== false,
          notFoundInCatalog: Boolean(data?.notFoundInCatalog),
          requestedDestination: String(data?.requestedDestination || ""),
          action: data?.action === "open_quote" ? "open_quote" : undefined,
          packages: Array.isArray(data?.packages) ? data.packages : [],
          comparePackages: Array.isArray(data?.comparePackages) ? data.comparePackages : [],
          faqs: Array.isArray(data?.faqs) ? data.faqs : [],
          chips: Array.isArray(data?.followUpChips) ? data.followUpChips : DEFAULT_CHIPS,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content: "Network error. Please check your connection and try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleResetChat = () => {
    clearAdvisorState();
    setSessionId(createAdvisorSessionId());
    setMessages([buildGreetingMessage(pathname || "/")]);
    setPlan(null);
    setActivePackage(null);
    setQDoneRef(null);
  };

  const handleExpandFullScreen = () => {
    saveAdvisorState({ sessionId, messages, plan, contact });
    onClose();
    router.push("/advisor");
  };

  const handleQuoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (qSubmitting) return;
    setQSubmitting(true);
    try {
      const chatSummary = messages
        .slice(-6)
        .map((m) => `${m.role === "user" ? "Customer" : "Advisor"}: ${m.content}`)
        .join("\n");

      const res = await fetch("/api/advisor/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: qName,
          customerEmail: qEmail,
          customerPhone: qPhone,
          destination: qDest,
          travelDates: qDates,
          nights: qNights,
          adults: qAdults,
          children: qChildren,
          budgetText: qBudget,
          notes: qNotes,
          packageTitle: plan?.title || "",
          chatSummary,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(String(data?.error || "Could not submit your request."), "error");
        return;
      }
      setQDoneRef(String(data?.referenceCode || "ENQ"));
      showToast(String(data?.message || "Custom quote request submitted!"));
    } catch {
      showToast("Network error submitting request.", "error");
    } finally {
      setQSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="NIMO AI Tour Advisor"
      className="fixed bottom-4 right-4 z-50 flex max-h-[85vh] w-[calc(100vw-2rem)] max-w-[420px] flex-col overflow-hidden rounded-3xl border border-[#e6e9f2] bg-white shadow-[0_24px_65px_-16px_rgba(11,16,38,0.28)] sm:bottom-5 sm:right-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 bg-navy px-4 py-3 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
            <FontAwesomeIcon icon={faWandMagicSparkles} className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">NIMO AI Advisor</p>
            <p className="flex items-center gap-1.5 text-[10px] text-white/70">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Portal-only · Live DB
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleResetChat}
            aria-label="Start new chat"
            title="New Chat"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <FontAwesomeIcon icon={faRotateRight} className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleExpandFullScreen}
            aria-label="Open full screen AI Advisor"
            title="Full Screen Advisor"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <FontAwesomeIcon icon={faUpRightAndDownLeftFromCenter} className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close NIMO AI Advisor"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Merged Tabs: AI Chat | Quick Enquiry */}
      <div className="grid grid-cols-2 border-b border-[#eceef4] bg-[#f8f9fc] p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl transition ${
            tab === "chat" ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"
          }`}
        >
          <FontAwesomeIcon icon={faComments} className="h-3 w-3 text-primary" aria-hidden="true" />
          AI Chat
        </button>
        <button
          type="button"
          onClick={() => setTab("quote")}
          className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl transition ${
            tab === "quote" ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"
          }`}
        >
          <FontAwesomeIcon icon={faEnvelopeOpenText} className="h-3 w-3 text-primary" aria-hidden="true" />
          Quick Enquiry
        </button>
      </div>

      {/* CHAT TAB */}
      {tab === "chat" && (
        <>
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#f6f7fb] p-3.5 text-xs">
            {messages.map((m) => (
              <div key={m.id} className={m.role === "user" ? "flex justify-end" : "space-y-2"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-tr-sm bg-navy px-3.5 py-2.5 text-white"
                      : `max-w-[94%] rounded-2xl rounded-tl-sm border px-3.5 py-2.5 leading-relaxed ${
                          m.inScope === false
                            ? "border-amber-200 bg-amber-50 text-amber-900"
                            : "border-[#e8ebf2] bg-white text-navy"
                        }`
                  }
                >
                  <p className="whitespace-pre-line">{m.content}</p>
                </div>

                {/* Package Cards — clicking asks AI for full details instead of leaving chat */}
                {Array.isArray(m.packages) && m.packages.length > 0 && (
                  <div className="space-y-2">
                    {m.packages.slice(0, 3).map((pkg) => (
                      <div
                        key={`${m.id}-${pkg.slug}`}
                        className="flex items-center gap-2 rounded-xl border border-[#e6e9f2] bg-white p-2 transition hover:border-primary/50 hover:shadow-sm"
                      >
                        <button
                          type="button"
                          onClick={() => void sendMessage(`Tell me details about ${pkg.title}`, pkg)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <img
                            src={pkg.coverImage || "/images/figma/raw_20.png"}
                            alt={pkg.title}
                            className="h-14 w-16 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold text-navy">{pkg.title}</p>
                            <p className="truncate text-[10px] text-muted">
                              {pkg.nights}N/{pkg.days}D · {pkg.destinationName}
                            </p>
                            <p className="mt-0.5 text-[11px] font-extrabold text-primary">
                              {formatPrice(Number(pkg.pricePerPersonBase) || 0, currency)}{" "}
                              <span className="font-normal text-muted">/person</span>
                            </p>
                          </div>
                        </button>
                        <div className="flex shrink-0 flex-col items-end gap-1 pr-0.5">
                          <button
                            type="button"
                            onClick={() => void sendMessage(`Tell me details about ${pkg.title}`, pkg)}
                            className="inline-flex min-h-[26px] items-center gap-1 rounded-full bg-peach px-2.5 text-[10px] font-bold text-primary transition hover:bg-primary hover:text-white"
                          >
                            Details
                          </button>
                          <Link
                            href={`/packages/${pkg.slug}`}
                            onClick={onClose}
                            aria-label={`Open ${pkg.title} page`}
                            title="Open package page"
                            className="inline-flex items-center gap-1 px-1 text-[9px] font-semibold text-muted hover:text-navy"
                          >
                            Page
                            <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-2 w-2" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline Auto-Filled Booking / Quote Form right inside chat (no tab redirect!) */}
                {(m.notFoundInCatalog || m.action === "open_quote") && (
                  <InlineQuoteCard
                    destination={m.requestedDestination || m.packages?.[0]?.destinationName || activePackage?.destinationName || plan?.destination || ""}
                    pkg={m.packages?.[0] || activePackage || null}
                    plan={plan}
                    defaultAdults={qAdults}
                    recentMessages={messages}
                  />
                )}

                {/* Continue on WhatsApp Handoff */}
                {(() => {
                  if (m.role !== "assistant" || m.inScope === false || m.id.startsWith("greet-")) {
                    return null;
                  }
                  const hasCtx =
                    (Array.isArray(m.packages) && m.packages.length > 0) || m.notFoundInCatalog;
                  if (!hasCtx) return null;
                  const topPkg = m.packages?.[0];
                  const waText = topPkg
                    ? `Hi NIMO-Travels! I was chatting with NIMO AI Advisor about "${topPkg.title}" (${topPkg.nights}N/${topPkg.days}D, ${formatPrice(Number(topPkg.pricePerPersonBase) || 0, currency)}/person). Can we continue on WhatsApp?`
                    : `Hi NIMO-Travels! I'd like a custom quote for ${m.requestedDestination || "my trip"} (asked via NIMO AI Advisor).`;
                  const waHref = buildWhatsAppUrl(
                    contact?.whatsappNumber || fallbackWaNumber,
                    waText
                  );
                  if (!waHref) return null;
                  return (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#16a34a] px-3.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#15803d]"
                    >
                      <FontAwesomeIcon icon={faWhatsapp} className="h-3.5 w-3.5" aria-hidden="true" />
                      Continue on WhatsApp
                      <FontAwesomeIcon icon={faArrowRight} className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  );
                })()}

                {/* Quick Chips */}
                {m.role === "assistant" && Array.isArray(m.chips) && m.chips.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {m.chips.map((chip) => (
                      <button
                        key={`${m.id}-${chip}`}
                        type="button"
                        onClick={() => void sendMessage(chip)}
                        className="rounded-full border border-[#dfe3ef] bg-white px-2.5 py-1 text-[10px] font-semibold text-navy transition hover:border-primary hover:bg-peach hover:text-primary"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#e8ebf2] bg-white px-3.5 py-2 text-[11px] text-muted">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
                Searching live catalog...
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="flex items-center gap-2 border-t border-[#eceef4] bg-white p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={800}
              placeholder="Ask about packages, prices, FAQs..."
              aria-label="Message NIMO AI Tour Advisor"
              className="min-h-[40px] min-w-0 flex-1 rounded-full border border-[#e3e6ee] bg-[#f8f9fc] px-4 text-xs outline-none focus:border-primary focus:bg-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm transition hover:bg-primary-hover disabled:opacity-50"
            >
              <FontAwesomeIcon icon={faPaperPlane} className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </>
      )}

      {/* MERGED QUICK ENQUIRY / CUSTOM QUOTE TAB */}
      {tab === "quote" && (
        <div className="flex-1 overflow-y-auto p-4 text-xs">
          {qDoneRef ? (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 text-center">
              <FontAwesomeIcon icon={faCircleCheck} className="mx-auto h-9 w-9 text-emerald-600" aria-hidden="true" />
              <p className="text-sm font-extrabold text-navy">Request Raised!</p>
              <p className="text-xs text-gray-700">
                Reference <span className="font-mono font-bold text-primary">{qDoneRef}</span> has been logged with our team. A confirmation summary has been emailed to{" "}
                <strong>{qEmail}</strong>.
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setQDoneRef(null);
                    setQNotes("");
                    setTab("chat");
                  }}
                  className="btn-outline min-h-[38px] text-xs"
                >
                  Back to Chat
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleQuoteSubmit} className="space-y-3">
              <p className="text-[11px] text-muted">
                Share your trip details — we raise your query in our team panel and email you a full confirmation copy.
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  required
                  value={qName}
                  onChange={(e) => setQName(e.target.value)}
                  placeholder="Full Name *"
                  className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                />
                <input
                  required
                  type="email"
                  value={qEmail}
                  onChange={(e) => setQEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  value={qPhone}
                  onChange={(e) => setQPhone(e.target.value)}
                  placeholder="Phone / WhatsApp"
                  className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                />
                <input
                  required
                  value={qDest}
                  onChange={(e) => setQDest(e.target.value)}
                  placeholder="Destination *"
                  className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={qDates}
                  onChange={(e) => setQDates(e.target.value)}
                  placeholder="Preferred Dates / Month"
                  className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                />
                <input
                  value={qBudget}
                  onChange={(e) => setQBudget(e.target.value)}
                  placeholder="Budget (e.g. ₹80,000)"
                  className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3 outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] font-bold text-muted">Nights</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={qNights}
                    onChange={(e) => setQNights(Math.max(1, Number(e.target.value) || 5))}
                    className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] px-2.5 outline-none focus:border-primary"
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
                    className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] px-2.5 outline-none focus:border-primary"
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
                    className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] px-2.5 outline-none focus:border-primary"
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={qNotes}
                onChange={(e) => setQNotes(e.target.value)}
                placeholder="Hotel preference, flights, special occasions..."
                className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={qSubmitting}
                className="btn-primary min-h-[42px] w-full text-xs disabled:opacity-60"
              >
                {qSubmitting ? "Submitting..." : "Submit Quote & Email Me Summary"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
