"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faQuoteLeft } from "@fortawesome/free-solid-svg-icons";
import { useLivePageConfig } from "@/lib/useLivePageConfig";
import type { PageConfigDTO, PageSectionConfig } from "@/lib/pageDefaults";

export function TestimonialsClient({
  items,
  pageConfig,
}: {
  items: any[];
  pageConfig?: PageConfigDTO;
}) {
  const { orderedSections } = useLivePageConfig("testimonials", pageConfig);
  const safeItems = Array.isArray(items) ? items : [];

  const renderSection = (sec: PageSectionConfig): ReactNode => {
    const limit = Math.max(1, Math.round(Number(sec.limit) || 9));
    switch (sec.id) {
      case "testimonials-hero":
        return (
          <section key={sec.id} className="hero-wash border-b border-[#eceef4] py-12">
            <div className="container-vt grid grid-cols-1 items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-7">
                <p className="text-xs text-muted">
                  <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
                  <strong className="text-navy">{sec.title || "Testimonials"}</strong>
                </p>
                <h1 className="mt-2 text-4xl font-extrabold text-navy sm:text-[44px]">
                  {sec.title || "Testimonials"}
                </h1>
                {sec.badge && <p className="mt-3 text-sm font-bold text-navy">{sec.badge}</p>}
                <p className="mt-1 text-sm text-gray-600">
                  {sec.subtitle || "Wondering what it's like to travel with us? Hear directly from the people who've been there, done that, & loved it!"}
                </p>
              </div>
              <div className="md:col-span-5 md:flex md:justify-end">
                <img
                  src={sec.image || "/images/figma/raw_12.jpeg"}
                  alt="Happy NIMO-Travels travelers"
                  className="h-52 w-full max-w-sm rounded-3xl object-cover shadow-card"
                />
              </div>
            </div>
          </section>
        );

      case "testimonials-grid":
        return (
          <section key={sec.id} className="container-vt py-14">
            {sec.title && (
              <div className="mb-8 text-center">
                <h2 className="text-2xl font-extrabold text-navy">{sec.title}</h2>
                {sec.subtitle && <p className="mt-1 text-sm text-muted">{sec.subtitle}</p>}
              </div>
            )}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {safeItems.slice(0, limit).map((t: any, i: number) => (
                <article
                  key={i}
                  className={`flex flex-col justify-between rounded-2xl border p-6 shadow-sm transition hover:shadow-card ${
                    i % 2 === 1 ? "border-primary/40 bg-peach/20" : "border-[#eceef4] bg-white"
                  }`}
                >
                  <div>
                    <FontAwesomeIcon icon={faQuoteLeft} className="h-5 w-5 text-primary/40" aria-hidden="true" />
                    <p className="mt-3 text-sm leading-relaxed text-gray-700">&ldquo;{t?.quote}&rdquo;</p>
                  </div>
                  <div className="mt-6 flex items-center gap-3 border-t border-[#f0f2f7] pt-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                      {(t?.authorName || "T").slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-navy">{t?.authorName || "Traveler"}</p>
                      <p className="text-[11px] text-muted">{t?.authorRole || "Verified Guest"}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <div className="bg-white pb-16">{orderedSections.map((sec) => renderSection(sec))}</div>;
}
