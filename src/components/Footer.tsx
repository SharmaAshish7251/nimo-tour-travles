"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faPhone,
  faEnvelope,
  faStar,
  faArrowRight,
  faUsers,
  faHeadset,
  faShieldHalved,
  faCircleCheck,
  faCircleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import {
  faLinkedinIn,
  faFacebookF,
  faInstagram,
  faXTwitter,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { useApp } from "@/components/AppProvider";
import { CurrencySwitcher } from "@/components/CurrencySwitcher";
import {
  DEFAULT_FOOTER_CONFIG,
  normalizeSiteLayout,
  type FooterConfig,
} from "@/lib/siteLayoutDefaults";

function renderBrandWordmark(brandName: string) {
  const safe = String(brandName ?? "").trim() || "NIMO-Travels";
  const dashIdx = safe.indexOf("-");
  if (dashIdx > 0 && dashIdx < safe.length - 1) {
    return (
      <>
        <span className="text-white">{safe.slice(0, dashIdx)}</span>
        <span className="text-primary">{safe.slice(dashIdx)}</span>
      </>
    );
  }
  return <span className="text-white">{safe}</span>;
}

function formatCopyright(raw: string, brandName: string): string {
  const currentYear = String(new Date().getFullYear());
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) {
    return `© ${currentYear} ${brandName || "NIMO-Travels"}. All rights reserved.`;
  }
  return trimmed
    .replace(/\{year\}/gi, currentYear)
    .replace(/©\s*Copyright\s+/i, "© ")
    .replace(/All\s+Right\s+Reserved/i, "All rights reserved")
    .replace(/\b2025\b/g, currentYear);
}

export function Footer() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { currency, setCurrency } = useApp();
  const [cfg, setCfg] = useState<FooterConfig>(DEFAULT_FOOTER_CONFIG);

  const [emailInput, setEmailInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subFeedback, setSubFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/site-layout")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.footer) return;
        setCfg(normalizeSiteLayout(d.header, d.footer).footer);
      })
      .catch(() => {});

    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "NIMO_LAYOUT_DRAFT" && e.data?.layout?.footer) {
        setCfg(normalizeSiteLayout(e.data.layout.header, e.data.layout.footer).footer);
      }
    };
    window.addEventListener("message", onMsg);
    return () => {
      active = false;
      window.removeEventListener("message", onMsg);
    };
  }, []);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim();
    if (!cleaned || submitting) return;
    setSubmitting(true);
    setSubFeedback(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleaned, source: "footer" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubFeedback({
          type: "error",
          text: String(data?.error || "Could not subscribe. Please try again."),
        });
        return;
      }
      setEmailInput("");
      setSubFeedback({
        type: "success",
        text: String(data?.message || "Subscribed! Watch your inbox for curated deals."),
      });
    } catch {
      setSubFeedback({
        type: "error",
        text: "Network error. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const socials = [
    { key: "linkedin", href: cfg.socialLinks?.linkedin, icon: faLinkedinIn, label: "LinkedIn" },
    { key: "facebook", href: cfg.socialLinks?.facebook, icon: faFacebookF, label: "Facebook" },
    { key: "instagram", href: cfg.socialLinks?.instagram, icon: faInstagram, label: "Instagram" },
    { key: "twitter", href: cfg.socialLinks?.twitter, icon: faXTwitter, label: "X / Twitter" },
    { key: "youtube", href: cfg.socialLinks?.youtube, icon: faYoutube, label: "YouTube" },
  ].filter((s) => Boolean(String(s.href ?? "").trim()));

  const ratingShort = String(cfg.googleRating || "4.7/5").replace(/\.0$/, "");
  const reviewsShort = String(cfg.googleReviewsCount || "2,300+").replace(/\s*reviews?/i, "").trim();

  const trustItems = [
    { icon: faUsers, label: "20,000+ Happy Travelers" },
    { icon: faStar, label: `${ratingShort} Google Reviews (${reviewsShort})` },
    { icon: faHeadset, label: "24×7 Concierge Support" },
    { icon: faShieldHalved, label: "100% Secure Bookings" },
  ];

  const col1Links = Array.isArray(cfg.col1Links) ? cfg.col1Links : [];
  const destLinks = Array.isArray(cfg.destinationsLinks) ? cfg.destinationsLinks : [];
  const col2Links = Array.isArray(cfg.col2Links) ? cfg.col2Links : [];

  return (
    <footer className="relative bg-[#060922] text-white">
      {/* Subtle Brand Top Accent Hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#eb662b] to-transparent"
      />

      {/* "Our Customers Love" Photo Strip — shown on Home (/) */}
      {isHome && cfg.showReviewStripOnHome && (
        <div className="border-b border-white/10 pt-14">
          <div className="container-vt text-center">
            <h3 className="text-xl font-bold">{cfg.reviewTitle}</h3>
            <p className="mt-1 text-sm text-white/60">{cfg.reviewSubtitle}</p>
            <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-white/10 bg-white/5 px-6 py-3">
              <span className="text-lg font-extrabold tracking-tight">
                <span className="text-[#4285F4]">G</span>
                <span className="text-[#EA4335]">o</span>
                <span className="text-[#FBBC05]">o</span>
                <span className="text-[#4285F4]">g</span>
                <span className="text-[#34A853]">l</span>
                <span className="text-[#EA4335]">e</span>
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-bold">{cfg.googleRating}</span>
                <div className="flex text-[#f5b400]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <FontAwesomeIcon key={s} icon={faStar} className="h-4 w-4" aria-hidden="true" />
                  ))}
                </div>
              </div>
              <span className="text-sm text-white/70">{cfg.googleReviewsCount}</span>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
              {(cfg.reviewPhotos ?? []).slice(0, 5).map((src, i) => (
                <div key={`${src}-${i}`} className="overflow-hidden rounded-t-2xl">
                  <img
                    src={src || "/images/figma/raw_20.png"}
                    alt={`Happy traveler ${i + 1}`}
                    className="h-44 w-full object-cover transition duration-300 hover:scale-105"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Footer Content */}
      <div className="container-vt py-12 lg:py-14">
        {/* Top Row: Brand Summary + Newsletter Signup Card */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img
                src={cfg.logoUrl || "/svg/figma/logo_mark.svg"}
                alt={cfg.brandName}
                className="h-8 w-auto max-w-[160px] object-contain brightness-0 invert"
              />
              <span className="text-[22px] font-extrabold tracking-tight">
                {renderBrandWordmark(cfg.brandName)}
              </span>
            </Link>
            <p className="mt-4 max-w-md text-[13px] leading-[1.75] text-[#a8b0c7]">
              {cfg.bio}
            </p>
          </div>

          {cfg.showNewsletter !== false && (
            <div className="lg:col-span-6 lg:flex lg:justify-end">
              <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
                <h4 className="text-sm font-bold text-white sm:text-[15px]">
                  {cfg.newsletterTitle || "Get Exclusive Holiday Deals"}
                </h4>
                <p className="mt-1 text-xs text-[#a8b0c7]">
                  {cfg.newsletterSubtitle || "Handpicked offers & new itineraries — no spam."}
                </p>
                <form
                  onSubmit={handleSubscribe}
                  className="mt-4 flex flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="Enter your email address"
                    aria-label="Email address for holiday deals"
                    className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 text-xs text-white placeholder:text-white/40 outline-none transition focus:border-primary"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-full bg-primary px-6 text-xs font-bold text-white shadow-pill transition hover:bg-primary-hover disabled:opacity-60"
                  >
                    {submitting ? "Joining..." : "Subscribe"}
                  </button>
                </form>
                {subFeedback && (
                  <p
                    role="status"
                    className={`mt-2.5 flex items-center gap-1.5 text-[11px] font-medium ${
                      subFeedback.type === "success" ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    <FontAwesomeIcon
                      icon={subFeedback.type === "success" ? faCircleCheck : faCircleExclamation}
                      className="h-3 w-3 shrink-0"
                      aria-hidden="true"
                    />
                    {subFeedback.text}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 4-Column Balanced Navigation & Contact Grid */}
        <div className="mt-10 grid grid-cols-1 gap-8 border-t border-white/10 pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Company */}
          <div>
            <h4 className="mb-4 text-sm font-bold text-white">{cfg.col1Title || "Company"}</h4>
            <ul className="space-y-2.5 text-[13px] text-[#a8b0c7]">
              {col1Links.map((lk, i) => (
                <li key={`c1-${i}`}>
                  <Link
                    href={lk.href || "#"}
                    className="transition hover:text-white"
                  >
                    {lk.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Destinations */}
          <div>
            <h4 className="mb-4 text-sm font-bold text-white">
              {cfg.destinationsTitle || "Destinations"}
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#a8b0c7]">
              {destLinks.map((lk, i) => (
                <li key={`dest-${i}`}>
                  <Link
                    href={lk.href || "/packages"}
                    className="transition hover:text-white"
                  >
                    {lk.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/packages"
                  className="inline-flex items-center gap-1.5 font-semibold text-primary transition hover:text-[#ff834d]"
                >
                  View All
                  <FontAwesomeIcon icon={faArrowRight} className="h-2.5 w-2.5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Support */}
          <div>
            <h4 className="mb-4 text-sm font-bold text-white">{cfg.col2Title || "Support"}</h4>
            <ul className="space-y-2.5 text-[13px] text-[#a8b0c7]">
              {col2Links.map((lk, i) => (
                <li key={`c2-${i}`}>
                  <Link
                    href={lk.href || "#"}
                    className="transition hover:text-white"
                  >
                    {lk.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact & Social */}
          <div>
            <h4 className="mb-4 text-sm font-bold text-white">
              {cfg.contactTitle || "Contact & Social"}
            </h4>
            <div className="space-y-3 text-[13px]">
              {cfg.address && (
                <div className="flex items-start gap-3 text-[#c8cfe0]">
                  <FontAwesomeIcon icon={faLocationDot} className="mt-1 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="leading-relaxed">{cfg.address}</span>
                </div>
              )}
              {cfg.phone && (
                <div>
                  <a
                    href={`tel:${String(cfg.phone).replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-3 text-[#c8cfe0] transition hover:text-white"
                  >
                    <FontAwesomeIcon icon={faPhone} className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{cfg.phone}</span>
                  </a>
                </div>
              )}
              {cfg.email && (
                <div>
                  <a
                    href={`mailto:${cfg.email}`}
                    className="inline-flex items-center gap-3 text-[#c8cfe0] transition hover:text-white"
                  >
                    <FontAwesomeIcon icon={faEnvelope} className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{cfg.email}</span>
                  </a>
                </div>
              )}
            </div>

            {socials.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {socials.map((s) => (
                  <a
                    key={s.key}
                    href={s.href}
                    target={s.href && s.href !== "#" ? "_blank" : undefined}
                    rel={s.href && s.href !== "#" ? "noopener noreferrer" : undefined}
                    aria-label={s.label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition hover:border-primary hover:bg-primary hover:text-white"
                  >
                    <FontAwesomeIcon icon={s.icon} className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Trust Strip — exact 4-column grid aligned with columns above */}
        {cfg.showTrustStrip !== false && (
          <div className="mt-10 grid grid-cols-1 gap-y-3 border-y border-white/10 py-5 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4 lg:gap-y-0">
            {trustItems.map((it) => (
              <div
                key={it.label}
                className="flex items-center justify-start gap-2.5 text-xs font-semibold text-[#c8cfe0]"
              >
                <FontAwesomeIcon icon={it.icon} className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>{it.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Legal Bar — padded right/bottom so floating Quick Enquiry never overlaps */}
      <div className="border-t border-white/10">
        <div className="container-vt flex flex-col items-center justify-between gap-3 py-5 pb-24 text-[11px] text-[#8d96b0] sm:flex-row sm:pb-5 sm:pr-52 lg:pr-56">
          <p>{formatCopyright(cfg.copyrightText, cfg.brandName)}</p>
          <div className="flex flex-wrap items-center justify-center gap-3.5 sm:justify-end">
            {(cfg.legalLinks ?? []).map((lk, i) => (
              <span key={`lg-${i}`} className="inline-flex items-center gap-3.5">
                {i > 0 && <span className="text-white/25">&middot;</span>}
                <Link href={lk.href || "#"} className="transition hover:text-white">
                  {lk.label}
                </Link>
              </span>
            ))}
            {cfg.showCurrency && (
              <CurrencySwitcher
                value={currency}
                onChange={(next) => setCurrency(next)}
                variant="footer"
              />
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
