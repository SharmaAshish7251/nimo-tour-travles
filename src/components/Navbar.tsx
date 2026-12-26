"use client";

import Link from "next/link";
import { useState } from "react";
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

export function Navbar() {
  const { user, setUser, currency, setCurrency, openAuthModal, showToast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUserMenuOpen(false);
    showToast("Signed out successfully");
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#eceef4] bg-white/95 backdrop-blur">
      <div className="container-vt flex h-[74px] items-center justify-between gap-4">
        {/* Brand Logo (exact Figma logo mark) */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src="/svg/figma/logo_mark.svg"
            alt="Vacay Thrills"
            className="h-8 w-auto"
          />
          <span className="text-[21px] font-extrabold tracking-tight text-[#0b1026]">
            Vacay <span className="text-primary">Thrills</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 text-[14px] font-medium text-[#14182b] lg:flex">
          <div className="group relative">
            <Link
              href="/packages"
              className="flex items-center gap-1 py-2 transition hover:text-primary"
            >
              Explore Destinations <FontAwesomeIcon icon={faChevronDown} className="h-3 w-3" aria-hidden="true" />
            </Link>
            <div className="invisible absolute left-0 top-full w-56 rounded-2xl border border-[#eceef4] bg-white p-2 opacity-0 shadow-card transition group-hover:visible group-hover:opacity-100">
              {["Dubai", "Phuket", "Paris", "Singapore", "Turkey", "Norway", "London"].map((d) => (
                <Link
                  key={d}
                  href={`/packages?destination=${d.toLowerCase()}`}
                  className="block rounded-xl px-3.5 py-2 text-sm text-[#14182b] hover:bg-peach hover:text-primary"
                >
                  {d}
                </Link>
              ))}
            </div>
          </div>

          <div className="group relative">
            <Link
              href="/packages"
              className="flex items-center gap-1 py-2 transition hover:text-primary"
            >
              Tour Packages <FontAwesomeIcon icon={faChevronDown} className="h-3 w-3" aria-hidden="true" />
            </Link>
            <div className="invisible absolute left-0 top-full w-56 rounded-2xl border border-[#eceef4] bg-white p-2 opacity-0 shadow-card transition group-hover:visible group-hover:opacity-100">
              <Link href="/packages?packageType=customizable" className="block rounded-xl px-3.5 py-2 text-sm hover:bg-peach hover:text-primary">
                Customizable Packages
              </Link>
              <Link href="/packages?packageType=group" className="block rounded-xl px-3.5 py-2 text-sm hover:bg-peach hover:text-primary">
                Group Departures
              </Link>
              <Link href="/packages?premium=true" className="block rounded-xl px-3.5 py-2 text-sm hover:bg-peach hover:text-primary">
                Luxury & Premium
              </Link>
            </div>
          </div>

          <div className="group relative">
            <Link
              href="/packages"
              className="flex items-center gap-1 py-2 transition hover:text-primary"
            >
              Theme Packages <FontAwesomeIcon icon={faChevronDown} className="h-3 w-3" aria-hidden="true" />
            </Link>
            <div className="invisible absolute left-0 top-full w-56 rounded-2xl border border-[#eceef4] bg-white p-2 opacity-0 shadow-card transition group-hover:visible group-hover:opacity-100">
              {[
                { label: "Honeymoon Special", slug: "honeymoon" },
                { label: "Family Tours", slug: "family" },
                { label: "Beach Tours", slug: "beach" },
                { label: "Next-Gen Adventures", slug: "adventure" },
                { label: "Culture & Heritage", slug: "culture" },
              ].map((t) => (
                <Link
                  key={t.slug}
                  href={`/packages?theme=${t.slug}`}
                  className="block rounded-xl px-3.5 py-2 text-sm hover:bg-peach hover:text-primary"
                >
                  {t.label}
                </Link>
              ))}
            </div>
          </div>

          <Link href="/contact" className="py-2 transition hover:text-primary">
            Contact Us
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <div className="flex items-center gap-1 rounded-full border border-[#eceef4] px-2.5 py-1.5 text-xs font-semibold text-[#14182b]">
            <FontAwesomeIcon icon={faGlobe} className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bg-transparent outline-none"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="AED">AED</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>

          <Link
            href="/plan-trip"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-pill transition hover:bg-primary-hover"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" /> Plan Your Trip
          </Link>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((s) => !s)}
                className="flex items-center gap-2 rounded-full border border-[#eceef4] py-1 pl-1 pr-3 text-sm font-medium hover:bg-gray-50"
              >
                <img
                  src={user.avatar || "/images/figma/raw_13.jpeg"}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover"
                />
                <span className="max-w-[110px] truncate">{user.name}</span>
                <FontAwesomeIcon icon={faChevronDown} className="h-3 w-3 text-muted" aria-hidden="true" />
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
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <FontAwesomeIcon icon={faRightFromBracket} className="h-4 w-4" aria-hidden="true" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm font-semibold">
              <button
                onClick={() => openAuthModal("login")}
                className="flex items-center gap-1.5 px-2 py-1.5 text-[#14182b] hover:text-primary"
              >
                <FontAwesomeIcon icon={faUser} className="h-3.5 w-3.5" aria-hidden="true" /> Login
              </button>
              <span className="text-gray-300">/</span>
              <button
                onClick={() => openAuthModal("signup")}
                className="px-2 py-1.5 text-[#14182b] hover:text-primary"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileOpen((s) => !s)}
          className="rounded-lg p-2 text-[#14182b] lg:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <FontAwesomeIcon icon={faXmark} className="h-6 w-6" aria-hidden="true" /> : <FontAwesomeIcon icon={faBars} className="h-6 w-6" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#eceef4] bg-white px-4 pb-6 pt-4 lg:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium">
            <Link href="/packages" onClick={() => setMobileOpen(false)} className="py-1.5">Explore Destinations</Link>
            <Link href="/packages" onClick={() => setMobileOpen(false)} className="py-1.5">Tour Packages</Link>
            <Link href="/about" onClick={() => setMobileOpen(false)} className="py-1.5">About Us</Link>
            <Link href="/blogs" onClick={() => setMobileOpen(false)} className="py-1.5">Travelogs</Link>
            <Link href="/faqs" onClick={() => setMobileOpen(false)} className="py-1.5">FAQs</Link>
            <Link href="/contact" onClick={() => setMobileOpen(false)} className="py-1.5">Contact Us</Link>
            <Link href="/account/bookings" onClick={() => setMobileOpen(false)} className="py-1.5 text-primary">My Bookings</Link>
            <Link href="/admin" onClick={() => setMobileOpen(false)} className="py-1.5 font-semibold text-navy">Admin Panel</Link>
            <Link href="/plan-trip" onClick={() => setMobileOpen(false)} className="btn-primary mt-2 w-full">
              + Plan Your Trip
            </Link>
            {!user && (
              <div className="flex gap-2 pt-2">
                <button onClick={() => { setMobileOpen(false); openAuthModal("login"); }} className="btn-outline flex-1">
                  Login
                </button>
                <button onClick={() => { setMobileOpen(false); openAuthModal("signup"); }} className="btn-primary flex-1">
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
