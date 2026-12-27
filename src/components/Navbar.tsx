"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronDown,
  faPlus,
  faUser,
  faRightFromBracket,
  faBriefcase,
  faCommentDots,
  faGaugeHigh,
  faBars,
  faXmark,
  faGlobe,
} from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";
import type { CurrencyCode } from "@/lib/utils";
import {
  DEFAULT_HEADER_CONFIG,
  normalizeSiteLayout,
  type HeaderConfig,
} from "@/lib/siteLayoutDefaults";

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { user, setUser, currency, setCurrency, openAuthModal, showToast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cfg, setCfg] = useState<HeaderConfig>(DEFAULT_HEADER_CONFIG);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [userMenuOpen]);

  useEffect(() => {
    let active = true;
    fetch("/api/site-layout")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.header) return;
        setCfg(normalizeSiteLayout(d.header, d.footer).header);
      })
      .catch(() => {});

    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "NIMO_LAYOUT_DRAFT" && e.data?.layout?.header) {
        setCfg(normalizeSiteLayout(e.data.layout.header, e.data.layout.footer).header);
      }
    };
    window.addEventListener("message", onMsg);
    return () => {
      active = false;
      window.removeEventListener("message", onMsg);
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUserMenuOpen(false);
    showToast("Signed out successfully");
  };

  const transparentOnHome = isHome && !scrolled && !mobileOpen;

  return (
    <header
      className={`z-40 w-full transition-all duration-300 ${
        isHome ? "fixed inset-x-0 top-0" : "sticky top-0"
      } ${
        transparentOnHome
          ? "border-b border-transparent bg-transparent"
          : "border-b border-[#f0f1f6] bg-white/95 shadow-sm backdrop-blur-md"
      }`}
    >
      {/* Optional Announcement Bar */}
      {cfg.announcementEnabled && cfg.announcementText && (
        <div className="bg-navy px-4 py-2 text-center text-[11px] font-semibold text-white">
          <Link href={cfg.announcementLink || "#"} className="hover:text-primary hover:underline">
            {cfg.announcementText}
          </Link>
        </div>
      )}

      <div className="container-vt flex h-[76px] items-center justify-between gap-4">
        {/* Left: Brand Logo + Primary Nav */}
        <div className="flex min-w-0 items-center gap-6 xl:gap-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <img
              src={cfg.logoUrl || "/svg/figma/logo_mark.svg"}
              alt={`${cfg.brandPrefix}${cfg.brandAccent}`}
              className="h-8 w-auto max-w-[160px] object-contain"
            />
            <span className="text-[20px] font-extrabold tracking-tight text-[#0b1026]">
              {cfg.brandPrefix}
              <span className="text-primary">{cfg.brandAccent}</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 text-[13px] font-semibold text-[#14182b] lg:flex">
            {(cfg.navItems ?? []).map((item) =>
              Array.isArray(item.children) && item.children.length > 0 ? (
                <div key={item.id} className="group relative">
                  <Link
                    href={item.href || "/"}
                    className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 transition hover:text-primary ${
                      transparentOnHome ? "hover:bg-white/75" : "hover:bg-peach/60"
                    }`}
                  >
                    {item.label}
                    <FontAwesomeIcon icon={faChevronDown} className="h-2.5 w-2.5 text-[#5c6070]" aria-hidden="true" />
                  </Link>
                  <div className="invisible absolute left-0 top-full pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100">
                    <div className="w-56 rounded-2xl border border-[#eceef4] bg-white p-2 shadow-card">
                      {item.children.map((sub, si) => (
                        <Link
                          key={`${item.id}-${si}`}
                          href={sub.href || "#"}
                          className="block rounded-xl px-3.5 py-2 text-sm font-medium text-[#14182b] hover:bg-peach hover:text-primary"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.id}
                  href={item.href || "/"}
                  className={`rounded-full px-3.5 py-2 transition hover:text-primary ${
                    transparentOnHome ? "hover:bg-white/75" : "hover:bg-peach/60"
                  }`}
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>
        </div>

        {/* Right Actions — CTA stands alone, currency sits quietly at far right (global UX) */}
        <div className="hidden shrink-0 items-center gap-3.5 lg:flex">
          {cfg.showCta && cfg.ctaLabel && (
            <Link
              href={cfg.ctaLink || "/plan-trip"}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-primary px-5 text-[13px] font-semibold text-white shadow-pill transition hover:-translate-y-0.5 hover:bg-primary-hover"
            >
              <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
              {cfg.ctaLabel}
            </Link>
          )}

          {user ? (
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((s) => !s)}
                className={`flex min-h-[40px] items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-[13px] font-semibold text-[#14182b] transition ${
                  transparentOnHome
                    ? "border-white/80 bg-white/85 shadow-sm backdrop-blur-sm hover:bg-white"
                    : "border-[#e6e9f2] bg-white hover:bg-[#f8f9fc]"
                }`}
              >
                <img
                  src={user.avatar || "/images/figma/raw_13.jpeg"}
                  alt={user.name || "Account"}
                  className="h-7 w-7 rounded-full object-cover"
                />
                <span className="max-w-[110px] truncate">{user.name}</span>
                <FontAwesomeIcon icon={faChevronDown} className="h-2.5 w-2.5 text-muted" aria-hidden="true" />
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-[#eceef4] bg-white p-2 shadow-card">
                  <Link href="/account/bookings" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-peach hover:text-primary">
                    <FontAwesomeIcon icon={faBriefcase} className="h-4 w-4" aria-hidden="true" /> My Bookings
                  </Link>
                  <Link href="/account/enquiries" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-peach hover:text-primary">
                    <FontAwesomeIcon icon={faCommentDots} className="h-4 w-4" aria-hidden="true" /> My Enquiries
                  </Link>
                  <Link href="/account/profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-peach hover:text-primary">
                    <FontAwesomeIcon icon={faUser} className="h-4 w-4" aria-hidden="true" /> My Profile
                  </Link>
                  {(user.role === "admin" || user.role === "agent") && (
                    <Link href="/admin" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-primary hover:bg-peach">
                      <FontAwesomeIcon icon={faGaugeHigh} className="h-4 w-4" aria-hidden="true" /> Admin Panel
                    </Link>
                  )}
                  <hr className="my-1.5 border-[#eceef4]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <FontAwesomeIcon icon={faRightFromBracket} className="h-4 w-4" aria-hidden="true" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            cfg.showAuthButtons && (
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#14182b]">
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="flex items-center gap-1.5 px-1.5 py-1.5 transition hover:text-primary"
                >
                  <FontAwesomeIcon icon={faUser} className="h-3.5 w-3.5 text-[#3b3f54]" aria-hidden="true" />
                  Login
                </button>
                <span className="text-[#c7cbd6]">|</span>
                <button
                  type="button"
                  onClick={() => openAuthModal("signup")}
                  className="px-1.5 py-1.5 transition hover:text-primary"
                >
                  Sign Up
                </button>
              </div>
            )
          )}

          {cfg.showCurrency && (
            <div className="flex items-center gap-1 border-l border-[#d5d8e4]/70 pl-3 text-[12px] font-semibold text-[#3b3f54] transition hover:text-primary">
              <FontAwesomeIcon icon={faGlobe} className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              <select
                aria-label="Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="cursor-pointer bg-transparent outline-none"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="AED">AED</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((s) => !s)}
          className="rounded-lg p-2 text-[#14182b] lg:hidden"
          aria-label="Toggle Menu"
        >
          <FontAwesomeIcon icon={mobileOpen ? faXmark : faBars} className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#eceef4] bg-white px-4 pb-6 pt-4 lg:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium">
            {(cfg.navItems ?? []).map((item) => (
              <Link key={`mob-${item.id}`} href={item.href || "/"} onClick={() => setMobileOpen(false)} className="py-1.5">
                {item.label}
              </Link>
            ))}
            <Link href="/account/bookings" onClick={() => setMobileOpen(false)} className="py-1.5 text-primary">
              My Bookings
            </Link>
            {(user?.role === "admin" || user?.role === "agent") && (
              <Link href="/admin" onClick={() => setMobileOpen(false)} className="py-1.5 font-semibold text-navy">
                Admin Panel
              </Link>
            )}
            {cfg.showCta && cfg.ctaLabel && (
              <Link href={cfg.ctaLink || "/plan-trip"} onClick={() => setMobileOpen(false)} className="btn-primary mt-2 w-full">
                + {cfg.ctaLabel}
              </Link>
            )}
            {!user && cfg.showAuthButtons && (
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => { setMobileOpen(false); openAuthModal("login"); }} className="btn-outline flex-1">
                  Login
                </button>
                <button type="button" onClick={() => { setMobileOpen(false); openAuthModal("signup"); }} className="btn-primary flex-1">
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
