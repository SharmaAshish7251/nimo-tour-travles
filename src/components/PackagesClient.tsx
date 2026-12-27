"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStar, faCheck, faSliders, faXmark, faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { Price } from "@/components/Price";
import { useApp } from "@/components/AppProvider";

const PAGE_SIZE = 4;

export function PackagesClient({
  initialPackages,
  initialDestination = "",
  initialTheme = "",
  initialQuery = "",
}: {
  initialPackages: any[];
  initialDestination?: string;
  initialTheme?: string;
  initialQuery?: string;
}) {
  const router = useRouter();
  const { openEnquiry } = useApp();
  const [maxNights, setMaxNights] = useState(11);
  const [minStars, setMinStars] = useState(0);
  const [maxBudget, setMaxBudget] = useState(200000);
  const [selectedCities, setSelectedCities] = useState<string[]>(
    initialDestination ? [initialDestination.toLowerCase()] : []
  );
  const [selectedThemes, setSelectedThemes] = useState<string[]>(
    initialTheme ? [initialTheme.toLowerCase()] : []
  );
  const [pkgType, setPkgType] = useState<string>("");
  const [premiumOnly, setPremiumOnly] = useState(false);
  const [sortBy, setSortBy] = useState("recommended");
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const toggle = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const clearAll = () => {
    setMaxNights(11);
    setMinStars(0);
    setMaxBudget(200000);
    setSelectedCities([]);
    setSelectedThemes([]);
    setPkgType("");
    setPremiumOnly(false);
    setCurrentPage(1);
    router.replace("/packages", { scroll: false });
  };

  const filtered = useMemo(() => {
    let list = Array.isArray(initialPackages) ? [...initialPackages] : [];
    if (initialQuery) {
      const q = initialQuery.toLowerCase();
      list = list.filter(
        (p) =>
          (p?.title ?? "").toLowerCase().includes(q) ||
          (p?.destinationName ?? "").toLowerCase().includes(q) ||
          (p?.summary ?? "").toLowerCase().includes(q)
      );
    }
    list = list.filter((p) => (Number(p?.nights) || 0) <= maxNights);
    if (minStars > 0) list = list.filter((p) => (Number(p?.hotelStarCategory) || 0) >= minStars);
    list = list.filter((p) => (Number(p?.basePricePerPerson) || 0) <= maxBudget);
    if (selectedCities.length > 0) {
      list = list.filter((p) =>
        selectedCities.some(
          (c) =>
            (p?.destinationSlug ?? "").toLowerCase().includes(c) ||
            (p?.destinationName ?? "").toLowerCase().includes(c) ||
            (p?.cityBreakdown ?? []).some((cb: string) => (cb ?? "").toLowerCase().includes(c))
        )
      );
    }
    if (selectedThemes.length > 0) {
      list = list.filter((p) =>
        selectedThemes.some((t) => (p?.themes ?? []).map((x: string) => (x ?? "").toLowerCase()).includes(t))
      );
    }
    if (pkgType) list = list.filter((p) => p?.packageType === pkgType);
    if (premiumOnly) list = list.filter((p) => Boolean(p?.isPremium));

    if (sortBy === "price_asc") list.sort((a, b) => (Number(a?.basePricePerPerson) || 0) - (Number(b?.basePricePerPerson) || 0));
    if (sortBy === "price_desc") list.sort((a, b) => (Number(b?.basePricePerPerson) || 0) - (Number(a?.basePricePerPerson) || 0));
    if (sortBy === "rating") list.sort((a, b) => (Number(b?.ratingAvg) || 0) - (Number(a?.ratingAvg) || 0));
    if (sortBy === "duration") list.sort((a, b) => (Number(a?.nights) || 0) - (Number(b?.nights) || 0));
    return list;
  }, [initialPackages, initialQuery, maxNights, minStars, maxBudget, selectedCities, selectedThemes, pkgType, premiumOnly, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filtered.length);

  useEffect(() => {
    setCurrentPage(1);
  }, [maxNights, minStars, maxBudget, selectedCities, selectedThemes, pkgType, premiumOnly, sortBy]);

  const filterPanel = (
    <div className="space-y-6 rounded-2xl border border-[#eceef4] bg-white p-5 shadow-card">
      <div className="flex items-center justify-between border-b border-[#f0f2f7] pb-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wide text-navy">Filters</h3>
        <button onClick={clearAll} className="text-xs font-semibold text-primary hover:underline">
          Clear
        </button>
      </div>

      {/* Duration */}
      <div>
        <div className="flex justify-between text-xs font-bold text-navy">
          <span>Duration (in nights)</span>
          <span className="text-primary">Up to {maxNights}N</span>
        </div>
        <input
          type="range"
          min={2}
          max={11}
          value={maxNights}
          onChange={(e) => setMaxNights(Number(e.target.value))}
          className="mt-3 w-full accent-[#eb662b]"
        />
        <div className="flex justify-between text-[11px] text-muted"><span>2N</span><span>11N</span></div>
      </div>

      {/* Hotel Category */}
      <div>
        <p className="mb-2.5 text-xs font-bold text-navy">Hotel Category</p>
        <div className="flex flex-wrap gap-2">
          {[3, 4, 5].map((s) => (
            <button
              key={s}
              onClick={() => setMinStars(minStars === s ? 0 : s)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                minStars === s
                  ? "border-primary bg-peach text-primary"
                  : "border-[#e3e6ee] text-gray-600 hover:border-primary"
              }`}
            >
              {s}★+
            </button>
          ))}
        </div>
      </div>

      {/* Budget */}
      <div>
        <div className="flex justify-between text-xs font-bold text-navy">
          <span>Max Budget / Person</span>
          <Price amount={maxBudget} className="text-primary" />
        </div>
        <input
          type="range"
          min={30000}
          max={200000}
          step={5000}
          value={maxBudget}
          onChange={(e) => setMaxBudget(Number(e.target.value))}
          className="mt-3 w-full accent-[#eb662b]"
        />
      </div>

      {/* Cities / Destinations */}
      <div>
        <p className="mb-2.5 text-xs font-bold text-navy">Destinations</p>
        <div className="space-y-2 text-xs text-gray-700">
          {["dubai", "phuket", "paris", "singapore", "turkey", "norway"].map((c) => (
            <label key={c} className="flex cursor-pointer items-center gap-2 capitalize">
              <input
                type="checkbox"
                checked={selectedCities.includes(c)}
                onChange={() => toggle(selectedCities, setSelectedCities, c)}
                className="h-4 w-4 accent-[#eb662b]"
              />
              {c}
            </label>
          ))}
        </div>
      </div>

      {/* Themes */}
      <div>
        <p className="mb-2.5 text-xs font-bold text-navy">Themes</p>
        <div className="space-y-2 text-xs text-gray-700">
          {["honeymoon", "family", "beach", "adventure", "culture"].map((t) => (
            <label key={t} className="flex cursor-pointer items-center gap-2 capitalize">
              <input
                type="checkbox"
                checked={selectedThemes.includes(t)}
                onChange={() => toggle(selectedThemes, setSelectedThemes, t)}
                className="h-4 w-4 accent-[#eb662b]"
              />
              {t}
            </label>
          ))}
        </div>
      </div>

      {/* Package Type */}
      <div>
        <p className="mb-2.5 text-xs font-bold text-navy">Package Type</p>
        <div className="flex gap-2">
          {["customizable", "group"].map((type) => (
            <button
              key={type}
              onClick={() => setPkgType(pkgType === type ? "" : type)}
              className={`flex-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold capitalize transition ${
                pkgType === type
                  ? "border-primary bg-primary text-white"
                  : "border-[#e3e6ee] text-gray-600"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Premium */}
      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-navy">
        <input
          type="checkbox"
          checked={premiumOnly}
          onChange={(e) => setPremiumOnly(e.target.checked)}
          className="h-4 w-4 accent-[#eb662b]"
        />
        Premium Packages Only
      </label>
    </div>
  );

  return (
    <div className="bg-[#f8f9fc] pb-16">
      {/* Hero Banner (exact Figma List screen) */}
      <div className="relative h-56 overflow-hidden">
        <img
          src="/images/figma/raw_20.png"
          alt="Explore packages"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy/90 via-navy/60 to-transparent" />
        <div className="container-vt relative flex h-full flex-col justify-center text-white">
          <p className="text-xs text-white/75">
            Home &gt; Explore Destinations{initialDestination ? ` > ${initialDestination}` : ""}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold capitalize sm:text-4xl">
            Explore {initialDestination || "International"} Packages
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/80">
            Make your next getaway unforgettable with customizable stays, curated tours, and transparent pricing.
          </p>
          <button
            onClick={() => openEnquiry(initialDestination)}
            className="btn-primary mt-4 w-fit py-2 text-xs"
          >
            Contact Us
          </button>
        </div>
      </div>

      <div className="container-vt mt-8">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <p className="text-sm font-bold text-navy">{filtered.length} Packages</p>
          <button
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-4 py-2 text-xs font-semibold"
          >
            <FontAwesomeIcon icon={faSliders} className="h-3.5 w-3.5" aria-hidden="true" /> Filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Desktop Left Filters */}
          <aside className="hidden lg:col-span-3 lg:block">{filterPanel}</aside>

          {/* Results */}
          <div className="lg:col-span-9">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-navy">
                Showing <strong>{filtered.length}</strong> Packages
              </p>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted">Sort by</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-lg border border-[#e3e6ee] bg-white px-3 py-1.5 font-semibold text-navy outline-none"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="duration">Duration</option>
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="card-vt p-12 text-center">
                <p className="text-lg font-bold text-navy">No packages match your filters</p>
                <button onClick={clearAll} className="btn-primary mt-4">Reset Filters</button>
              </div>
            ) : (
              <div className="space-y-5">
                {paginated.map((pkg) => (
                  <div
                    key={pkg.slug}
                    className="card-vt grid grid-cols-1 overflow-hidden transition hover:border-primary/40 md:h-[252px] md:grid-cols-12"
                  >
                    <div className="relative h-56 overflow-hidden md:col-span-4 md:h-full">
                      <img
                        src={pkg.coverImage || "/images/figma/raw_20.png"}
                        alt={pkg.title || "Holiday package"}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <span className="absolute right-3 top-3 rounded-md bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white">
                        {pkg.gallery?.length || 4} images
                      </span>
                    </div>
                    <div className="flex min-w-0 flex-col justify-between p-5 md:col-span-8 md:h-full">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h2 className="line-clamp-1 text-lg font-bold text-navy">{pkg.title}</h2>
                            <p className="mt-0.5 truncate text-xs text-muted">{pkg.routeSummary}</p>
                          </div>
                          <span className="shrink-0 rounded-full bg-peach px-3 py-1 text-xs font-bold text-primary">
                            {pkg.nights}N/{pkg.days}D
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-gray-600 sm:grid-cols-2">
                          {(pkg.highlights || []).slice(0, 4).map((h: string) => (
                            <span key={h} className="inline-flex min-w-0 items-center gap-1.5">
                              <FontAwesomeIcon icon={faCheck} className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                              <span className="truncate">{h}</span>
                            </span>
                          ))}
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 rounded bg-navy px-2 py-0.5 font-bold text-white">
                            <FontAwesomeIcon icon={faStar} className="h-3 w-3 text-[#f5b400]" aria-hidden="true" /> {pkg.ratingAvg}
                          </span>
                          <span className="font-semibold text-navy">Very Good</span>
                          <span className="text-muted">({pkg.reviewCount} reviews)</span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-[#f0f2f7] pt-3 md:mt-0">
                        <div>
                          <p className="text-[11px] text-muted">
                            From <span className="line-through"><Price amount={pkg.originalPricePerPerson} /></span>
                          </p>
                          <p className="text-xl font-extrabold text-navy">
                            <Price amount={pkg.basePricePerPerson} />
                            <span className="text-xs font-medium text-muted"> /Person</span>
                          </p>
                          <p className="text-[10px] text-muted">excl. tax</p>
                        </div>
                        <Link href={`/packages/${pkg.slug}`} className="btn-primary px-6 py-2.5 text-xs">
                          View Details
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Numbered Pagination (exact Figma List footer) */}
                <div className="flex flex-col items-center justify-center gap-3 pt-6">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => { setCurrentPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 220, behavior: "smooth" }); }}
                      aria-label="Previous page"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e3e6ee] bg-white text-xs text-navy transition hover:border-primary disabled:opacity-40"
                    >
                      <FontAwesomeIcon icon={faChevronLeft} className="h-3 w-3" aria-hidden="true" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => { setCurrentPage(pageNum); window.scrollTo({ top: 220, behavior: "smooth" }); }}
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                          safePage === pageNum
                            ? "bg-primary text-white shadow-pill"
                            : "border border-transparent bg-white text-navy hover:border-primary"
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => { setCurrentPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 220, behavior: "smooth" }); }}
                      aria-label="Next page"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e3e6ee] bg-white text-xs text-navy transition hover:border-primary disabled:opacity-40"
                    >
                      <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-xs text-muted">
                    Showing results <strong>{rangeStart}–{rangeEnd}</strong> of <strong>{filtered.length}</strong>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45 lg:hidden">
          <div className="h-full w-80 overflow-y-auto bg-white p-4">
            <div className="mb-3 flex justify-end">
              <button onClick={() => setMobileFilterOpen(false)} aria-label="Close filters" className="rounded-full p-1 hover:bg-gray-100">
                <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
