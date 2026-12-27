"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLocationDot, faPhone, faEnvelope, faStar } from "@fortawesome/free-solid-svg-icons";

const FOOTER_PHOTOS = [
  "/images/figma/raw_12.jpeg",
  "/images/figma/raw_1.jpeg",
  "/images/figma/raw_13.jpeg",
  "/images/figma/raw_19.png",
  "/images/figma/raw_20.png",
];

export function Footer() {
  const [brand, setBrand] = useState({
    brandName: "NIMO-Travels",
    contactEmail: "info@nimotravels.com",
    contactPhone: "+91 12345 78901",
    address: "Connaught Place, New Delhi, India",
  });

  useEffect(() => {
    let active = true;
    fetch("/api/settings/pricing")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setBrand({
          brandName: d.brandName || "NIMO-Travels",
          contactEmail: d.contactEmail || "info@nimotravels.com",
          contactPhone: d.contactPhone || "+91 12345 78901",
          address: d.address || "Connaught Place, New Delhi, India",
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return (
    <footer className="bg-navy text-white">
      {/* Our Customers Love strip (exact Figma Home-4 footer top) */}
      <div className="border-b border-navy-border pt-14">
        <div className="container-vt text-center">
          <h3 className="text-xl font-bold">Our Customers Love</h3>
          <p className="mt-1 text-sm text-white/60">
            Loved by travelers &amp; industry partners across the world
          </p>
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
              <span className="text-lg font-bold">4.7/5.0</span>
              <div className="flex text-[#f5b400]">
                {[1, 2, 3, 4, 5].map((s) => (
                  <FontAwesomeIcon key={s} icon={faStar} className="h-4 w-4" aria-hidden="true" />
                ))}
              </div>
            </div>
            <span className="text-sm text-white/70">2300+ Reviews</span>
          </div>

          {/* Traveler Photo Strip */}
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {FOOTER_PHOTOS.map((src, i) => (
              <div key={i} className="overflow-hidden rounded-t-2xl">
                <img
                  src={src}
                  alt={`Happy NIMO-Travels traveler ${i + 1}`}
                  className="h-44 w-full object-cover transition duration-300 hover:scale-105"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="container-vt py-14">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <img src="/svg/figma/logo_mark.svg" alt="NIMO-Travels" className="h-7 w-auto" />
          <span className="text-2xl font-extrabold">
            NIMO-<span className="text-primary">Travels</span>
          </span>
        </Link>
        <p className="mt-4 max-w-4xl text-sm leading-relaxed text-white/65">
          NIMO-Travels is India&apos;s leading online travel company that delivers tailor-made
          international holidays. Our intelligent trip planner and curated package engine let
          travelers build itineraries completely suited to their vibe and budget—saving time with
          instant clarity, 24×7 concierge support, and trusted global partners.
        </p>

        <div className="mt-12 grid grid-cols-2 gap-8 border-t border-navy-border pt-10 md:grid-cols-4">
          <div>
            <h4 className="mb-4 text-sm font-bold text-white">NIMO-Travels</h4>
            <ul className="space-y-2.5 text-sm text-white/65">
              <li><Link href="/about" className="hover:text-primary">About Us</Link></li>
              <li><Link href="/blogs" className="hover:text-primary">Travelogs</Link></li>
              <li><Link href="/faqs" className="hover:text-primary">FAQ&apos;s</Link></li>
              <li><Link href="/testimonials" className="hover:text-primary">Testimonials</Link></li>
              <li><Link href="/admin" className="hover:text-primary">Admin Console</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold text-white">Support</h4>
            <ul className="space-y-2.5 text-sm text-white/65">
              <li><Link href="/contact" className="hover:text-primary">Contact Us</Link></li>
              <li><Link href="/plan-trip" className="hover:text-primary">Plan Your Trip</Link></li>
              <li><Link href="/account/bookings" className="hover:text-primary">My Bookings</Link></li>
              <li><Link href="/account/enquiries" className="hover:text-primary">My Enquiries</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold text-white">Connect With Us</h4>
            <div className="flex items-center gap-3">
              {[
                { src: "/svg/figma/in.svg", label: "LinkedIn" },
                { src: "/svg/figma/fb.svg", label: "Facebook" },
                { src: "/svg/figma/ig.svg", label: "Instagram" },
              ].map((s) => (
                <a
                  key={s.label}
                  href="#"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-primary"
                >
                  <img src={s.src} alt={s.label} className="h-4 w-4 brightness-0 invert" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-bold text-white">Contact</h4>
            <ul className="space-y-3 text-sm text-white/65">
              <li className="flex items-start gap-2.5">
                <FontAwesomeIcon icon={faLocationDot} className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{brand.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <FontAwesomeIcon icon={faPhone} className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <a href={`tel:${brand.contactPhone.replace(/\s+/g, "")}`} className="hover:text-primary">{brand.contactPhone}</a>
              </li>
              <li className="flex items-center gap-2.5">
                <FontAwesomeIcon icon={faEnvelope} className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <a href={`mailto:${brand.contactEmail}`} className="hover:text-primary">{brand.contactEmail}</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-navy-border pt-6 text-xs text-white/50 sm:flex-row">
          <p>© Copyright NIMO-Travels 2025, All Rights Reserved.</p>
          <div className="flex gap-4">
            <Link href="/faqs" className="hover:text-white">Terms Of Use</Link>
            <span>|</span>
            <Link href="/faqs" className="hover:text-white">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
