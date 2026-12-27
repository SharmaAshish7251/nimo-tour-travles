"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useLivePageConfig } from "@/lib/useLivePageConfig";
import type { PageConfigDTO, PageSectionConfig } from "@/lib/pageDefaults";

const CATEGORIES = ["All", "Destinations", "Cruises", "Travel Tips", "Adventure", "Beaches", "Couple Friendly"];

export function BlogsClient({
  blogs,
  pageConfig,
}: {
  blogs: any[];
  pageConfig?: PageConfigDTO;
}) {
  const { orderedSections } = useLivePageConfig("blogs", pageConfig);
  const [activeCat, setActiveCat] = useState("All");
  const safeBlogs = useMemo(() => (Array.isArray(blogs) ? blogs : []), [blogs]);
  const filtered = useMemo(
    () =>
      activeCat === "All"
        ? safeBlogs
        : safeBlogs.filter((b) => (b?.category ?? "").toLowerCase() === activeCat.toLowerCase()),
    [safeBlogs, activeCat]
  );
  const spotlight = useMemo(() => filtered[0] ?? safeBlogs[0] ?? null, [filtered, safeBlogs]);

  const renderSection = (sec: PageSectionConfig): ReactNode => {
    const limit = Math.max(1, Math.round(Number(sec.limit) || 6));
    switch (sec.id) {
      case "blogs-hero":
        return (
          <section key={sec.id} className="hero-wash border-b border-[#eceef4] py-12">
            <div className="container-vt grid grid-cols-1 items-center gap-8 md:grid-cols-12">
              <div className="md:col-span-7">
                <p className="text-xs text-muted">
                  <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
                  <strong className="text-navy">{sec.title || "Travelogs"}</strong>
                </p>
                <h1 className="mt-2 text-4xl font-extrabold text-navy sm:text-[44px]">
                  {sec.title || "Travelogs"}
                </h1>
                {sec.badge && <p className="mt-3 text-sm font-bold text-navy">{sec.badge}</p>}
                <p className="mt-1 text-sm text-gray-600">
                  {sec.subtitle || "From bustling cities to hidden villages, our blogs take you around the globe with helpful tips."}
                </p>
              </div>
              <div className="md:col-span-5 md:flex md:justify-end">
                <img
                  src={sec.image || "/images/figma/raw_10.png"}
                  alt={sec.title || "Travelogs"}
                  className="h-52 w-full max-w-sm rounded-3xl object-cover shadow-card"
                />
              </div>
            </div>
          </section>
        );

      case "blogs-categories":
        return (
          <section key={sec.id} className="container-vt pt-10">
            <h2 className="text-base font-bold text-navy">{sec.title || "Blogs Category"}</h2>
            <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-2">
              {CATEGORIES.slice(0, limit).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    activeCat === cat
                      ? "border-primary bg-primary text-white shadow-pill"
                      : "border-[#e3e6ee] bg-white text-navy hover:border-primary"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>
        );

      case "blogs-featured":
        return (
          <section key={sec.id} className="container-vt pt-10">
            <h2 className="text-xl font-extrabold text-navy">{sec.title || "Featured"}</h2>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
              {safeBlogs.slice(0, limit).map((b) => (
                <Link key={b.slug} href={`/blogs/${b.slug}`} className="group relative h-64 overflow-hidden rounded-2xl shadow-card">
                  <img src={b.coverImage || "/images/figma/raw_19.png"} alt={b.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[10px] font-bold text-navy">
                    {b.category}
                  </span>
                  <div className="absolute inset-x-4 bottom-4 text-white">
                    <p className="text-[10px] text-white/80">{b.publishedAt} • By {b.authorName}</p>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug">{b.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case "blogs-latest":
        return (
          <section key={sec.id} className="container-vt pt-12">
            <h2 className="text-xl font-extrabold text-navy">{sec.title || "Latest Articles"}</h2>
            {spotlight && (
              <div className="mt-5 grid grid-cols-1 items-center gap-6 overflow-hidden rounded-3xl border border-[#eceef4] bg-white p-4 shadow-card md:grid-cols-12 md:p-6">
                <img
                  src={spotlight.coverImage || "/images/figma/raw_11.png"}
                  alt={spotlight.title}
                  className="h-64 w-full rounded-2xl object-cover md:col-span-6"
                />
                <div className="md:col-span-6">
                  <span className="rounded-full bg-peach px-3 py-1 text-[11px] font-bold text-primary">
                    {spotlight.category}
                  </span>
                  <h3 className="mt-3 text-2xl font-extrabold text-navy">{spotlight.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-gray-600">{spotlight.excerpt}</p>
                  <Link href={`/blogs/${spotlight.slug}`} className="btn-primary mt-5">
                    Read More
                  </Link>
                </div>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
              {filtered.slice(0, limit).map((b) => (
                <Link key={`latest-${b.slug}`} href={`/blogs/${b.slug}`} className="group relative h-60 overflow-hidden rounded-2xl shadow-card">
                  <img src={b.coverImage || "/images/figma/raw_20.png"} alt={b.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[10px] font-bold text-navy">
                    {b.category}
                  </span>
                  <div className="absolute inset-x-4 bottom-4 text-white">
                    <p className="text-[10px] text-white/80">{b.publishedAt} • By {b.authorName}</p>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold">{b.title}</h3>
                  </div>
                </Link>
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
