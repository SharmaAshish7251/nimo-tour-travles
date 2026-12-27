"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass, faPlus } from "@fortawesome/free-solid-svg-icons";
import { useLivePageConfig } from "@/lib/useLivePageConfig";
import type { PageConfigDTO, PageSectionConfig } from "@/lib/pageDefaults";

export function FaqsClient({
  faqs,
  pageConfig,
}: {
  faqs: any[];
  pageConfig?: PageConfigDTO;
}) {
  const { orderedSections } = useLivePageConfig("faqs", pageConfig);
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState("All");
  const safeFaqs = useMemo(() => (Array.isArray(faqs) ? faqs : []), [faqs]);
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(safeFaqs.map((f) => f?.category || "General")))],
    [safeFaqs]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return safeFaqs.filter((f) => {
      const catOk = activeCat === "All" || (f?.category || "General") === activeCat;
      const qOk =
        !q ||
        (f?.question ?? "").toLowerCase().includes(q) ||
        (f?.answer ?? "").toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [safeFaqs, query, activeCat]);

  const renderSection = (sec: PageSectionConfig): ReactNode => {
    const limit = Math.max(1, Math.round(Number(sec.limit) || 12));
    switch (sec.id) {
      case "faqs-hero":
        return (
          <section key={sec.id} className="hero-wash border-b border-[#eceef4] py-12">
            <div className="container-vt text-center">
              <p className="text-xs text-muted">
                <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
                <strong className="text-navy">FAQs</strong>
              </p>
              <h1 className="mt-2 text-4xl font-extrabold text-navy">
                {sec.title || "Frequently Asked Questions"}
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                {sec.subtitle || "Everything you need to know before you pack your bags."}
              </p>
              <div className="mx-auto mt-6 flex max-w-lg items-center gap-2 rounded-full border border-[#e3e6ee] bg-white px-4 py-2.5 shadow-sm">
                <FontAwesomeIcon icon={faMagnifyingGlass} className="h-4 w-4 text-muted" aria-hidden="true" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={sec.badge || "Search questions..."}
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>
          </section>
        );

      case "faqs-list":
        return (
          <section key={sec.id} className="container-vt max-w-3xl py-12">
            <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveCat(c)}
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    activeCat === c
                      ? "border-primary bg-primary text-white shadow-pill"
                      : "border-[#e3e6ee] bg-white text-navy hover:border-primary"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filtered.length === 0 ? (
                <div className="card-vt p-8 text-center text-sm text-muted">No matching questions found.</div>
              ) : (
                filtered.slice(0, limit).map((f: any, idx: number) => (
                  <details key={idx} className="card-vt group p-5" open={idx === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-navy">
                      <span>{f?.question}</span>
                      <FontAwesomeIcon
                        icon={faPlus}
                        className="h-3.5 w-3.5 shrink-0 text-primary transition group-open:rotate-45"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-gray-600">{f?.answer}</p>
                  </details>
                ))
              )}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <div className="bg-white pb-16">{orderedSections.map((sec) => renderSection(sec))}</div>;
}
