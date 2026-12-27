"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faMobileScreenButton,
  faEnvelope,
  faStar,
  faGlobe,
} from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";
import type { CurrencyCode } from "@/lib/utils";
import {
  faLinkedinIn,
  faFacebookF,
  faInstagram,
  faXTwitter,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import {
  DEFAULT_FOOTER_CONFIG,
  normalizeSiteLayout,
  type FooterConfig,
} from "@/lib/siteLayoutDefaults";

export function Footer() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { currency, setCurrency } = useApp();
  const [cfg, setCfg] = useState<FooterConfig>(DEFAULT_FOOTER_CONFIG);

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

  const socials = [
    { key: "linkedin", href: cfg.socialLinks?.linkedin, icon: faLinkedinIn, label: "LinkedIn" },
    { key: "facebook", href: cfg.socialLinks?.facebook, icon: faFacebookF, label: "Facebook" },
    { key: "instagram", href: cfg.socialLinks?.instagram, icon: faInstagram, label: "Instagram" },
    { key: "twitter", href: cfg.socialLinks?.twitter, icon: faXTwitter, label: "X / Twitter" },
    { key: "youtube", href: cfg.socialLinks?.youtube, icon: faYoutube, label: "YouTube" },
  ].filter((s) => Boolean(String(s.href ?? "").trim()));

  return (
    <footer className="bg-[#060922] text-white">
      {/* "Our Customers Love" Photo Strip — shown on Home (/) matching Figma Home-4 */}
      {isHome && cfg.showReviewStripOnHome && (
        <div className="border-b border-white/10 pt-14">
          <div className="container-vt text-center">
            <h3 className="text-xl font-bold">{cfg.reviewTitle}</h3>
            <p className="mt-1 text-sm text-white/60">{cfg.reviewSubtitle}</p>
            <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-4 rounded-2xl bg-white/5 px-6 py-3">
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
      <div className="container-vt py-14">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <img
            src={cfg.logoUrl || "/svg/figma/logo_mark.svg"}
            alt={cfg.brandName}
            className="h-8 w-auto max-w-[180px] object-contain"
          />
          <span className="text-[22px] font-extrabold tracking-tight text-white">
            {cfg.brandName}
          </span>
        </Link>
        <p className="mt-4 max-w-5xl text-[12px] leading-[1.8] text-white/65">{cfg.bio}</p>

        {/* 4-Column Footer Grid */}
        <div className="mt-10 grid grid-cols-1 gap-10 border-t border-white/10 pt-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h4 className="mb-4 text-sm font-bold text-white">{cfg.col1Title}</h4>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[12px] text-white/70">
              {(cfg.col1Links ?? []).map((lk, i) => (
                <Link key={`c1-${i}`} href={lk.href || "#"} className="transition hover:text-primary">
                  {lk.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <h4 className="mb-4 text-sm font-bold text-white">{cfg.col2Title}</h4>
            <ul className="space-y-2.5 text-[12px] text-white/70">
              {(cfg.col2Links ?? []).map((lk, i) => (
                <li key={`c2-${i}`}>
                  <Link href={lk.href || "#"} className="transition hover:text-primary">
                    {lk.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="mb-4 text-sm font-bold text-white">{cfg.socialTitle}</h4>
            <div className="flex flex-wrap items-center gap-5 text-white">
              {socials.map((s) => (
                <a
                  key={s.key}
                  href={s.href}
                  target={s.href && s.href !== "#" ? "_blank" : undefined}
                  rel={s.href && s.href !== "#" ? "noopener noreferrer" : undefined}
                  aria-label={s.label}
                  className="transition hover:text-primary"
                >
                  <FontAwesomeIcon icon={s.icon} className="h-4 w-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3">
            <h4 className="mb-4 text-sm font-bold text-white">{cfg.contactTitle}</h4>
            <ul className="space-y-3.5 text-[12px] text-white/70">
              <li className="flex items-start gap-3">
                <FontAwesomeIcon icon={faLocationDot} className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                <span className="leading-relaxed">{cfg.address}</span>
              </li>
              <li className="flex items-center gap-3">
                <FontAwesomeIcon icon={faMobileScreenButton} className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                <a href={`tel:${String(cfg.phone || "").replace(/\s+/g, "")}`} className="transition hover:text-primary">
                  {cfg.phone}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <FontAwesomeIcon icon={faEnvelope} className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                <a href={`mailto:${cfg.email || ""}`} className="transition hover:text-primary">
                  {cfg.email}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="container-vt flex flex-col items-center justify-between gap-3 py-5 text-[11px] text-white/55 sm:flex-row">
          <p>{cfg.copyrightText}</p>
          <div className="flex flex-wrap items-center gap-4">
            {cfg.showCurrency && (
              <label className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white/85">
                <FontAwesomeIcon icon={faGlobe} className="h-3 w-3 text-primary" aria-hidden="true" />
                <select
                  aria-label="Footer currency selector"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="cursor-pointer bg-transparent outline-none"
                >
                  <option value="INR" className="text-navy">INR (₹)</option>
                  <option value="USD" className="text-navy">USD ($)</option>
                  <option value="AED" className="text-navy">AED</option>
                  <option value="EUR" className="text-navy">EUR (€)</option>
                  <option value="GBP" className="text-navy">GBP (£)</option>
                </select>
              </label>
            )}
            {(cfg.legalLinks ?? []).map((lk, i) => (
              <span key={`lg-${i}`} className="inline-flex items-center gap-4">
                {i > 0 && <span className="text-white/25">|</span>}
                <Link href={lk.href || "#"} className="hover:text-white">
                  {lk.label}
                </Link>
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
