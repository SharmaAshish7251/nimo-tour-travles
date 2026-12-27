"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMapPin,
  faUserCheck,
  faRoute,
  faUsers,
  faGlobe,
  faHeart,
} from "@fortawesome/free-solid-svg-icons";
import {
  faFacebookF,
  faInstagram,
  faLinkedinIn,
} from "@fortawesome/free-brands-svg-icons";
import { useLivePageConfig } from "@/lib/useLivePageConfig";
import type { PageConfigDTO, PageSectionConfig } from "@/lib/pageDefaults";

const STATS = [
  { icon: faMapPin, value: "240+", label: "Tours Completed" },
  { icon: faUserCheck, value: "3672+", label: "Happy Customers" },
  { icon: faRoute, value: "2500+", label: "Total Destinations" },
  { icon: faUsers, value: "325+", label: "Tour Experts" },
  { icon: faHeart, value: "202K", label: "Instagram Followers" },
  { icon: faGlobe, value: "68 Mn.+", label: "Monthly Active Views" },
];

const LEADERS = [
  { name: "Zane Smith", role: "CEO", img: "/images/figma/raw_13.jpeg" },
  { name: "Maya Mathy", role: "Founder", img: "/images/figma/raw_1.jpeg" },
  { name: "Elena Betiye", role: "Product Designer", img: "/images/figma/raw_12.jpeg" },
  { name: "Dominic Dara", role: "Head of Operations", img: "/images/figma/extra_1.jpeg" },
];

const LIFE_GALLERY = [
  { img: "/images/figma/raw_10.png", label: "Our Superheroes" },
  { img: "/images/figma/raw_11.png", label: "Parties & Fun Events" },
  { img: "/images/figma/raw_20.png", label: "Workspace" },
  { img: "/images/figma/raw_6.png", label: "Adventure Day" },
  { img: "/images/figma/raw_2.jpeg", label: "Global Offsites" },
  { img: "/images/figma/extra_6.jpeg", label: "Festival Nights" },
];

export function AboutClient({ pageConfig }: { pageConfig?: PageConfigDTO }) {
  const { orderedSections } = useLivePageConfig("about", pageConfig);

  const renderSection = (sec: PageSectionConfig): ReactNode => {
    const limit = Math.max(1, Math.round(Number(sec.limit) || 6));
    switch (sec.id) {
      case "about-hero":
        return (
          <section key={sec.id} className="hero-wash border-b border-[#eceef4] py-12">
            <div className="container-vt grid grid-cols-1 items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-7">
                <p className="text-xs text-muted">
                  <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
                  <strong className="text-navy">{sec.title || "About Us"}</strong>
                </p>
                <h1 className="mt-2 text-4xl font-extrabold text-navy sm:text-[44px]">
                  {sec.title || "About Us"}
                </h1>
                <p className="mt-3 text-sm font-bold text-navy">
                  {sec.subtitle || "Every Journey Starts with a Story — Here's Ours."}
                </p>
                {sec.badge && (
                  <p className="mt-1 max-w-xl text-sm text-gray-600">{sec.badge}</p>
                )}
              </div>
              <div className="md:col-span-5 md:flex md:justify-end">
                <img
                  src={sec.image || "/images/figma/raw_19.png"}
                  alt={sec.title || "About NIMO-Travels"}
                  className="h-52 w-full max-w-sm rounded-3xl object-cover shadow-card"
                />
              </div>
            </div>
          </section>
        );

      case "about-why":
        return (
          <section key={sec.id} className="container-vt py-16">
            <h2 className="text-2xl font-extrabold text-navy">{sec.title || "Why choose NIMO-Travels"}</h2>
            {sec.subtitle && <p className="mt-1 text-sm text-muted">{sec.subtitle}</p>}
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: "/svg/figma/ticket.svg", stat: "3580+", desc: "You're in control, with free cancellation and payment options to satisfy any plan or budget." },
                { icon: "/svg/figma/balloon.svg", stat: "2530+", desc: "Browse and book tours and activities so incredible, you'll want to tell your friends." },
                { icon: "/svg/figma/diamond.svg", stat: "2530+", desc: "High-quality standards. Verified stays and thousands of authentic traveler reviews." },
                { icon: "/svg/figma/medal.svg", stat: "2500+", desc: "New price? New plan? No problem. We're here to help you 24/7." },
              ].slice(0, limit).map((item, i) => (
                <div key={i} className="space-y-3">
                  <img src={item.icon} alt="" aria-hidden="true" className="h-12 w-12" />
                  <p className="text-sm font-extrabold text-navy">{item.stat}</p>
                  <p className="text-xs leading-relaxed text-gray-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>
        );

      case "about-stats": {
        const customStats: { value: string; label: string }[] =
          Array.isArray(sec.extra?.stats) && sec.extra.stats.length > 0
            ? sec.extra.stats
            : STATS;
        return (
          <section key={sec.id} className="bg-primary py-16 text-white">
            <div className="container-vt">
              <h2 className="text-2xl font-extrabold sm:text-3xl">{sec.title || "Numbers That Tell Our Story"}</h2>
              <p className="mt-1 max-w-2xl text-xs text-white/85">
                {sec.subtitle || "Traveling together and building unforgettable memories across every corner of the globe."}
              </p>
              <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {customStats.slice(0, limit).map((s, idx) => (
                  <div
                    key={`${s?.label ?? "stat"}-${idx}`}
                    className="flex flex-col items-center rounded-2xl bg-white p-5 text-center shadow-card"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-peach text-primary">
                      <FontAwesomeIcon icon={STATS[idx % STATS.length].icon} className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-xl font-extrabold text-primary">{s?.value || "0"}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-gray-600">{s?.label || "Metric"}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case "about-leaders": {
        const customLeaders: { name: string; role: string; img?: string }[] =
          Array.isArray(sec.extra?.leaders) && sec.extra.leaders.length > 0
            ? sec.extra.leaders
            : LEADERS;
        return (
          <section key={sec.id} className="container-vt py-16">
            <h2 className="text-2xl font-extrabold text-navy">{sec.title || "Our Leaders"}</h2>
            <p className="mt-1 text-sm text-muted">
              {sec.subtitle || "Meet the people steering our mission to make every journey seamless, meaningful, and unforgettable."}
            </p>
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {customLeaders.slice(0, limit).map((l, idx) => (
                <div key={`${l?.name ?? "leader"}-${idx}`} className="group relative h-80 overflow-hidden rounded-2xl shadow-card">
                  <img
                    src={l?.img || "/images/figma/raw_13.jpeg"}
                    alt={l?.name || "Team Leader"}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-center text-white">
                    <p className="text-sm font-bold">{l?.name || "Leader"}</p>
                    <p className="text-[11px] text-white/75">{l?.role || "Team"}</p>
                    <div className="mt-2.5 flex justify-center gap-3 text-xs text-white/80">
                      <FontAwesomeIcon icon={faFacebookF} className="h-3.5 w-3.5" aria-hidden="true" />
                      <FontAwesomeIcon icon={faInstagram} className="h-3.5 w-3.5" aria-hidden="true" />
                      <FontAwesomeIcon icon={faLinkedinIn} className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      }

      case "about-life":
        return (
          <section key={sec.id} className="section-lavender py-16">
            <div className="container-vt">
              <div className="text-center">
                <h2 className="text-2xl font-extrabold text-navy">{sec.title || "Life @ NIMO-Travels"}</h2>
                <p className="mt-1 text-xs text-muted">{sec.subtitle || "Where Passion Meets Purpose."}</p>
              </div>
              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {LIFE_GALLERY.slice(0, limit).map((item) => (
                  <div key={item.label} className="relative h-56 overflow-hidden rounded-2xl shadow-card">
                    <img src={item.img} alt={item.label} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <p className="absolute bottom-4 left-4 text-sm font-bold text-white">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <div className="bg-white">{orderedSections.map((sec) => renderSection(sec))}</div>;
}
