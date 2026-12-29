"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faCalendarDays,
  faMagnifyingGlass,
  faStar,
  faChevronRight,
  faChevronLeft,
  faPlay,
  faPhone,
  faArrowRight,
  faBuilding,
  faCar,
  faCompass,
  faQuoteLeft,
  faQuoteRight,
  faGlobe,
  faUmbrellaBeach,
  faCity,
  faMountainSun,
  faPlane,
  faHeart,
  faUsers,
  faSuitcaseRolling,
} from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";
import { Price } from "@/components/Price";
import { TrendingCarousel } from "@/components/TrendingCarousel";
import { InstagramFeedSection } from "@/components/InstagramFeedSection";
import {
  DEFAULT_HOME_SECTIONS,
  type PageConfigDTO,
  type PageSectionConfig,
} from "@/lib/pageDefaults";

interface HomeProps {
  data: {
    destinations: any[];
    themes: any[];
    packages: any[];
    blogs: any[];
    testimonials: any[];
    activities: any[];
  };
  pageConfig?: PageConfigDTO;
}

const FILTER_PILLS: { label: string; icon: any }[] = [
  { label: "All", icon: faGlobe },
  { label: "Dubai", icon: faCity },
  { label: "Thailand", icon: faUmbrellaBeach },
  { label: "Paris", icon: faBuilding },
  { label: "Singapore", icon: faCity },
  { label: "Turkey", icon: faMountainSun },
  { label: "Norway", icon: faCompass },
];

const FLOATING_AVATARS = [
  { src: "/images/figma/raw_1.jpeg", pos: "left-[4%] top-[24%] h-14 w-14" },
  { src: "/images/figma/raw_13.jpeg", pos: "left-[11%] bottom-[26%] h-11 w-11" },
  { src: "/images/figma/raw_12.jpeg", pos: "left-[19%] top-[62%] h-10 w-10" },
  { src: "/images/figma/raw_1.jpeg", pos: "right-[14%] top-[22%] h-12 w-12" },
  { src: "/images/figma/raw_13.jpeg", pos: "right-[5%] top-[48%] h-14 w-14" },
  { src: "/images/figma/raw_12.jpeg", pos: "right-[16%] bottom-[22%] h-11 w-11" },
];

export function HomeClient({ data, pageConfig }: HomeProps) {
  const router = useRouter();
  const { openEnquiry } = useApp();
  const [searchDest, setSearchDest] = useState("");
  const [searchDates, setSearchDates] = useState("");
  const [activePill, setActivePill] = useState("All");
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [videoOpen, setVideoOpen] = useState(false);
  const [liveDraftConfig, setLiveDraftConfig] = useState<PageConfigDTO | null>(null);
  const offersRef = useRef<HTMLDivElement | null>(null);
  const europeRef = useRef<HTMLDivElement | null>(null);
  const meRef = useRef<HTMLDivElement | null>(null);

  // Instant WYSIWYG preview listener for PageBuilderPanel right sidebar
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "NIMO_PAGE_DRAFT" && event.data?.slug === "home" && event.data?.config) {
        setLiveDraftConfig(event.data.config as PageConfigDTO);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const activeConfig = liveDraftConfig ?? pageConfig;

  const orderedSections = useMemo<PageSectionConfig[]>(() => {
    const raw =
      Array.isArray(activeConfig?.sections) && activeConfig.sections.length > 0
        ? activeConfig.sections
        : DEFAULT_HOME_SECTIONS;
    return [...raw]
      .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0))
      .filter((s) => s?.enabled !== false);
  }, [activeConfig?.sections]);

  const safePackages = useMemo(() => (Array.isArray(data?.packages) ? data.packages : []), [data?.packages]);
  const safeThemes = useMemo(() => (Array.isArray(data?.themes) ? data.themes : []), [data?.themes]);
  const safeActivities = useMemo(() => (Array.isArray(data?.activities) ? data.activities : []), [data?.activities]);
  const safeTestimonials = useMemo(() => (Array.isArray(data?.testimonials) ? data.testimonials : []), [data?.testimonials]);
  const safeBlogs = useMemo(() => (Array.isArray(data?.blogs) ? data.blogs : []), [data?.blogs]);
  const safeDestinations = useMemo(() => (Array.isArray(data?.destinations) ? data.destinations : []), [data?.destinations]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchDest.trim()) params.set("q", searchDest.trim());
    if (searchDates.trim()) params.set("dates", searchDates.trim());
    router.push(`/packages?${params.toString()}`);
  };

  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, Math.round(el.clientWidth * 0.72)), behavior: "smooth" });
  };

  const filterByTag = (list: any[], tag: string) => {
    const needle = String(tag ?? "").trim().toLowerCase();
    if (!needle || needle === "all") return list;
    const matches = list.filter(
      (p) =>
        (p?.destinationName ?? "").toLowerCase().includes(needle) ||
        (p?.destinationSlug ?? "").toLowerCase().includes(needle) ||
        (Array.isArray(p?.themes) ? p.themes : []).some((t: string) => String(t ?? "").toLowerCase().includes(needle)) ||
        (Array.isArray(p?.cityBreakdown) ? p.cityBreakdown : []).some((c: string) => String(c ?? "").toLowerCase().includes(needle))
    );
    return matches.length > 0 ? matches : list;
  };

  const activeTestimonial = useMemo(
    () => safeTestimonials[testimonialIdx % Math.max(1, safeTestimonials.length)] ?? null,
    [safeTestimonials, testimonialIdx]
  );

  const sanitizePhoto = (raw: string | undefined, fallback: string) => {
    const src = String(raw ?? "").trim();
    if (!src || src.includes("raw_10.png") || src.includes("raw_7.png")) {
      return fallback;
    }
    return src;
  };

  const trendingCards = useMemo(() => {
    const fromDb = safeDestinations
      .filter((d) => d?.isTrending)
      .map((d) => ({
        name: d?.name || "Destination",
        tours: `${Number(d?.tourCount) || 0}+ Tours`,
        img: sanitizePhoto(d?.thumbnail || d?.heroImage, "/images/figma/raw_20.png"),
        slug: d?.slug || "dubai",
      }));
    const fallback = [
      { name: "Melbourne", tours: "100+ Tours", img: "/images/figma/raw_11.png", slug: "norway" },
      { name: "Paris", tours: "118+ Tours", img: "/images/figma/raw_2.jpeg", slug: "paris" },
      { name: "Phuket", tours: "214+ Tours", img: "/images/figma/raw_20.png", slug: "phuket" },
      { name: "Columbia", tours: "88+ Tours", img: "/images/figma/raw_8.png", slug: "paris" },
      { name: "London", tours: "96+ Tours", img: "/images/figma/raw_15.jpeg", slug: "london" },
      { name: "Dubai", tours: "142+ Tours", img: "/images/figma/raw_5.jpeg", slug: "dubai" },
      { name: "Singapore", tours: "109+ Tours", img: "/images/figma/raw_4.jpeg", slug: "singapore" },
      { name: "Turkey", tours: "84+ Tours", img: "/images/figma/extra_3.jpeg", slug: "turkey" },
      { name: "Norway", tours: "64+ Tours", img: "/images/figma/raw_8.png", slug: "norway" },
    ];
    if (fromDb.length >= 6) return fromDb;
    return [...fromDb, ...fallback.filter((f) => !fromDb.some((x) => x.name.toLowerCase() === f.name.toLowerCase()))];
  }, [safeDestinations]);

  const europeCircles = useMemo(() => {
    const fromDb = safeDestinations
      .filter((d) => String(d?.region ?? "").toLowerCase() === "europe")
      .map((d) => ({
        name: d?.name || "Europe",
        img: sanitizePhoto(d?.thumbnail || d?.heroImage, "/images/figma/raw_2.jpeg"),
        slug: d?.slug || "paris",
      }));
    const fallback = [
      { name: "United Kingdom", img: "/images/figma/raw_15.jpeg", slug: "london" },
      { name: "Spain", img: "/images/figma/extra_4.jpeg", slug: "paris" },
      { name: "France", img: "/images/figma/raw_2.jpeg", slug: "paris" },
      { name: "Norway", img: "/images/figma/raw_11.png", slug: "norway" },
      { name: "Austria", img: "/images/figma/extra_2.jpeg", slug: "norway" },
      { name: "Finland", img: "/images/figma/raw_8.png", slug: "norway" },
      { name: "Italy", img: "/images/figma/extra_3.jpeg", slug: "paris" },
    ];
    if (fromDb.length >= 7) return fromDb;
    return [...fromDb, ...fallback.filter((f) => !fromDb.some((x) => x.name.toLowerCase() === f.name.toLowerCase()))];
  }, [safeDestinations]);

  const middleEastCircles = useMemo(() => {
    const fromDb = safeDestinations
      .filter((d) => String(d?.region ?? "").toLowerCase() === "middle-east")
      .map((d) => ({
        name: d?.name || "Dubai",
        img: sanitizePhoto(d?.thumbnail || d?.heroImage, "/images/figma/raw_5.jpeg"),
        slug: d?.slug || "dubai",
      }));
    const fallback = [
      { name: "Dubai", img: "/images/figma/raw_5.jpeg", slug: "dubai" },
      { name: "Abu Dhabi", img: "/images/figma/raw_16.jpeg", slug: "abu-dhabi" },
      { name: "Bahrain", img: "/images/figma/raw_14.jpeg", slug: "dubai" },
      { name: "Qatar", img: "/images/figma/extra_6.jpeg", slug: "dubai" },
      { name: "AlUla", img: "/images/figma/raw_6.png", slug: "dubai" },
      { name: "Saudi Arabia", img: "/images/figma/extra_2.jpeg", slug: "turkey" },
      { name: "Cairo", img: "/images/figma/extra_5.jpeg", slug: "dubai" },
    ];
    if (fromDb.length >= 7) return fromDb;
    return [...fromDb, ...fallback.filter((f) => !fromDb.some((x) => x.name.toLowerCase() === f.name.toLowerCase()))];
  }, [safeDestinations]);

  const renderTitleWithAccent = (full: string, accentWord: string) => {
    const text = String(full ?? "");
    const idx = text.toLowerCase().indexOf(accentWord.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <span className="text-primary">{text.slice(idx, idx + accentWord.length)}</span>
        {text.slice(idx + accentWord.length)}
      </>
    );
  };

  const renderSection = (sec: PageSectionConfig): ReactNode => {
    const limit = Math.max(1, Math.round(Number(sec.limit) || 4));
    const tag = String(sec.filterTag ?? "").trim();

    switch (sec.id) {
      case "hero":
        return (
          <section
            key={sec.id}
            className="hero-wash relative flex min-h-[78vh] items-center overflow-hidden pb-20 pt-[124px] sm:min-h-[82vh] md:min-h-[88vh] md:pb-24 md:pt-[148px]"
          >
            <img
              src={sec.image || "/images/figma/raw_18.png"}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />

            {/* Soft breathing ambient color orbs */}
            <div
              aria-hidden="true"
              className="hero-orb-drift pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-[#ffbe98]/35 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="hero-orb-drift pointer-events-none absolute -right-24 bottom-12 h-80 w-80 rounded-full bg-[#c9bdf7]/35 blur-3xl"
              style={{ animationDelay: "3s" }}
            />

            {/* Slowly rotating orbital rings matching Figma subtle compass feel */}
            <div
              aria-hidden="true"
              className="hero-orbit-spin pointer-events-none absolute left-1/2 top-1/2 hidden h-[520px] w-[520px] rounded-full border border-dashed border-[#eb662b]/20 lg:block"
            >
              <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-primary/50" />
            </div>
            <div
              aria-hidden="true"
              className="hero-orbit-spin-rev pointer-events-none absolute left-1/2 top-1/2 hidden h-[780px] w-[780px] rounded-full border border-[#7b61ff]/12 lg:block"
            >
              <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#7b61ff]/40" />
            </div>

            {/* Subtle gliding aeroplane across the upper arc */}
            <span
              aria-hidden="true"
              className="hero-plane-arc pointer-events-none absolute hidden text-primary/60 md:block"
            >
              <FontAwesomeIcon icon={faPlane} className="h-5 w-5" aria-hidden="true" />
            </span>

            {/* Decorative pulsing map pinpoint beacons */}
            <span
              aria-hidden="true"
              className="hero-pin-pulse pointer-events-none absolute left-[12%] top-[56%] hidden h-6 w-6 items-center justify-center rounded-full bg-white shadow-card sm:flex"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            </span>
            <span
              aria-hidden="true"
              className="hero-pin-pulse pointer-events-none absolute right-[10%] top-[34%] hidden h-7 w-7 items-center justify-center rounded-full bg-white shadow-card sm:flex"
              style={{ animationDelay: "1.1s" }}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            </span>

            {/* Floating clickable destination chips on wide desktop screens */}
            <Link
              href="/packages?destination=paris"
              className="hero-float-a absolute left-[4%] top-[28%] z-10 hidden items-center gap-2.5 rounded-2xl border border-white/80 bg-white/90 p-2 pr-3.5 shadow-card backdrop-blur-sm transition hover:scale-105 xl:flex"
            >
              <img
                src="/images/figma/raw_2.jpeg"
                alt="Paris"
                className="h-10 w-10 rounded-xl object-cover"
              />
              <div className="text-left">
                <p className="text-xs font-extrabold text-navy">Paris</p>
                <p className="text-[10px] font-semibold text-primary">118+ Tours</p>
              </div>
            </Link>

            <Link
              href="/packages?destination=dubai"
              className="hero-float-b absolute right-[4%] top-[52%] z-10 hidden items-center gap-2.5 rounded-2xl border border-white/80 bg-white/90 p-2 pr-3.5 shadow-card backdrop-blur-sm transition hover:scale-105 xl:flex"
            >
              <img
                src="/images/figma/raw_5.jpeg"
                alt="Dubai"
                className="h-10 w-10 rounded-xl object-cover"
              />
              <div className="text-left">
                <p className="text-xs font-extrabold text-navy">Dubai</p>
                <p className="text-[10px] font-semibold text-primary">142+ Tours</p>
              </div>
            </Link>

            <Link
              href="/packages?destination=phuket"
              className="hero-float-c absolute bottom-[14%] left-[9%] z-10 hidden items-center gap-2.5 rounded-2xl border border-white/80 bg-white/90 p-2 pr-3.5 shadow-card backdrop-blur-sm transition hover:scale-105 xl:flex"
            >
              <img
                src="/images/figma/raw_20.png"
                alt="Phuket"
                className="h-10 w-10 rounded-xl object-cover"
              />
              <div className="text-left">
                <p className="text-xs font-extrabold text-navy">Phuket</p>
                <p className="text-[10px] font-semibold text-primary">214+ Tours</p>
              </div>
            </Link>

            <div className="container-vt relative z-10 text-center">
              <div
                className="hero-fade-up mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/85 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-navy shadow-sm backdrop-blur-sm"
                style={{ animationDelay: "0.02s" }}
              >
                <FontAwesomeIcon icon={faPlane} className="h-3 w-3 text-primary" aria-hidden="true" />
                Curated International Holidays
              </div>

              <h1
                className="hero-fade-up mx-auto max-w-4xl text-[40px] font-extrabold leading-[1.08] tracking-tight sm:text-[56px] md:text-[68px]"
                style={{ animationDelay: "0.08s" }}
              >
                <span className="text-hero-gradient">{sec.title || "Discover the World,"}</span>
                <br />
                <span className="text-[#c98463]">{sec.subtitle || "Effortlessly!"}</span>
              </h1>
              {sec.badge && (
                <p
                  className="hero-fade-up mx-auto mt-4 max-w-xl text-sm text-gray-600 sm:text-base"
                  style={{ animationDelay: "0.16s" }}
                >
                  {sec.badge}
                </p>
              )}

              {/* Floating Pill Search Bar */}
              <form
                onSubmit={handleSearch}
                style={{ animationDelay: "0.24s" }}
                className="hero-fade-up mx-auto mt-9 flex max-w-[700px] flex-col items-stretch gap-2 rounded-3xl border border-[#eceef4] bg-white/95 p-2.5 shadow-search backdrop-blur-sm sm:flex-row sm:items-center sm:rounded-full"
              >
                <div className="flex flex-1 items-center gap-3 px-4 py-2 text-left">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-peach text-primary">
                    <FontAwesomeIcon icon={faLocationDot} className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-navy">Where</p>
                    <input
                      value={searchDest}
                      onChange={(e) => setSearchDest(e.target.value)}
                      placeholder="Search destinations"
                      className="w-full bg-transparent text-xs text-gray-700 outline-none placeholder:text-muted sm:text-[13px]"
                    />
                  </div>
                </div>

                <div className="hidden h-8 w-px bg-[#eceef4] sm:block" />

                <div className="flex flex-1 items-center gap-3 px-4 py-2 text-left">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-peach text-primary">
                    <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-navy">When</p>
                    <input
                      value={searchDates}
                      onChange={(e) => setSearchDates(e.target.value)}
                      placeholder="February 05 ~ March 14"
                      className="w-full bg-transparent text-xs text-gray-700 outline-none placeholder:text-muted sm:text-[13px]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  aria-label="Search packages"
                  className="flex h-12 w-full shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-pill transition hover:scale-105 hover:bg-primary-hover sm:w-12"
                >
                  <FontAwesomeIcon icon={faMagnifyingGlass} className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {/* Social Proof Strip — exact Figma 5-avatar stack + Trustpilot */}
              <div
                style={{ animationDelay: "0.32s" }}
                className="hero-fade-up mt-7 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-gray-600"
              >
                <div className="flex -space-x-2">
                  {[
                    "/images/figma/raw_1.jpeg",
                    "/images/figma/raw_13.jpeg",
                    "/images/figma/raw_12.jpeg",
                    "/images/figma/raw_1.jpeg",
                    "/images/figma/raw_13.jpeg",
                  ].map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt="Happy traveler"
                      className="h-7 w-7 rounded-full border-2 border-white object-cover shadow-sm"
                    />
                  ))}
                </div>
                <span className="font-semibold text-navy">20k+ Happy Customers</span>
                <span className="hidden text-gray-300 sm:inline">|</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 shadow-sm">
                  <FontAwesomeIcon icon={faStar} className="h-3.5 w-3.5 text-[#00b67a]" aria-hidden="true" />
                  <strong className="text-navy">Trustpilot</strong>
                  <span className="inline-flex items-center gap-0.5 text-[#00b67a]" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-[2px] bg-[#00b67a] text-[8px] text-white"
                      >
                        <FontAwesomeIcon icon={faStar} className="h-2 w-2" aria-hidden="true" />
                      </span>
                    ))}
                  </span>
                  <span className="font-bold text-navy">4.8/5</span>
                </span>
              </div>
            </div>
          </section>
        );

      case "trending":
        return (
          <TrendingCarousel
            key={sec.id}
            title={sec.title || "Trending Destinations"}
            ctaText={sec.ctaText || "See all"}
            ctaLink={sec.ctaLink || "/packages"}
            cards={trendingCards.slice(0, limit)}
            autoplay={sec.extra?.autoplay !== false}
            intervalSec={Math.round(Number(sec.extra?.intervalSec) || 4)}
            showArrows={sec.extra?.showArrows !== false}
            showDots={sec.extra?.showDots !== false}
            visibleMobile={Math.round(Number(sec.extra?.visibleMobile) || 2)}
            visibleTablet={Math.round(Number(sec.extra?.visibleTablet) || 3)}
            visibleDesktop={Math.round(Number(sec.extra?.visibleDesktop) || 6)}
          />
        );

      case "best-offers": {
        const offerPkgs = filterByTag(safePackages, tag).slice(0, Math.max(4, limit));
        return (
          <section key={sec.id} className="container-vt py-10">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-navy sm:text-2xl md:text-[26px]">
                  {sec.title || "Best Offers Exclusively For You"}
                </h2>
                <p className="mt-0.5 text-xs text-muted sm:text-sm">
                  {sec.subtitle || "Save extra with our exclusive deals!"}
                </p>
              </div>
              <Link href={sec.ctaLink || "/packages"} className="hidden text-xs font-semibold text-primary hover:underline sm:inline">
                {sec.ctaText || "See all offers"} →
              </Link>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => scrollRow(offersRef, -1)}
                aria-label="Scroll offers left"
                className="absolute -left-3 top-[42%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-primary shadow-card transition hover:bg-primary hover:text-white lg:inline-flex"
              >
                <FontAwesomeIcon icon={faChevronLeft} className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div
                ref={offersRef}
                className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible"
              >
                {offerPkgs.slice(0, 8).map((pkg) => (
                  <div
                    key={pkg.slug}
                    className="card-vt group flex w-[80%] shrink-0 snap-start flex-col overflow-hidden transition hover:-translate-y-1 sm:w-[46%] lg:w-auto"
                  >
                    <div className="relative h-44 overflow-hidden">
                      <img
                        src={pkg.coverImage || "/images/figma/raw_20.png"}
                        alt={pkg.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      {Number(pkg.discountPercent) > 0 && (
                        <span className="absolute left-3 top-3 rounded-md bg-primary px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow">
                          {pkg.discountPercent}% OFF
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        {pkg.destinationName}
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-[13.5px] font-bold leading-snug text-navy">
                        {pkg.title}
                      </h3>
                      <p className="mt-2 text-[11px] text-muted">
                        From <Price amount={pkg.basePricePerPerson} className="font-extrabold text-primary" /> /Person
                      </p>
                      <div className="mt-auto flex items-center justify-between border-t border-[#f0f2f7] pt-3">
                        <span className="text-[11px] font-medium text-gray-600">
                          {pkg.days} Days {pkg.nights} Nights
                        </span>
                        <Link
                          href={`/packages/${pkg.slug}`}
                          className="rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-primary-hover"
                        >
                          Book Now
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollRow(offersRef, 1)}
                aria-label="Scroll offers right"
                className="absolute -right-3 top-[42%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-white shadow-pill transition hover:bg-primary-hover lg:inline-flex"
              >
                <FontAwesomeIcon icon={faChevronRight} className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>
        );
      }

      case "featured-banner":
        return (
          <section key={sec.id} className="container-vt py-5">
            <div className="relative overflow-hidden rounded-3xl shadow-card">
              <img
                src={sec.image || "/images/figma/raw_4.jpeg"}
                alt={sec.title || "Featured Destination"}
                className="h-[280px] w-full object-cover sm:h-[330px]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#070f2b]/95 via-[#070f2b]/60 to-transparent" />
              <div className="absolute inset-y-0 left-0 flex flex-col justify-center p-7 text-white sm:p-12">
                <div className="flex items-center gap-2">
                  <img src="/svg/figma/logo_mark.svg" alt="" aria-hidden="true" className="h-4 w-auto brightness-0 invert" />
                  <span className="text-[11px] font-semibold tracking-wider text-white/85">
                    {sec.badge || "NIMO-Travels"}
                  </span>
                </div>
                <h2 className="mt-1.5 text-4xl font-extrabold uppercase tracking-tight sm:text-5xl md:text-[54px]">
                  {sec.title || "SINGAPORE"}
                </h2>
                <p className="mt-1.5 max-w-md text-[11px] font-semibold uppercase tracking-[0.2em] text-white/85 sm:text-xs">
                  {sec.subtitle || "The Heart of Unexplored Hidden Gems"}
                </p>
                <p className="mt-4 text-xs font-semibold tracking-wider text-white/85">
                  STARTING FROM{" "}
                  <Price amount={Number(sec.extra?.priceBase) || 62983} className="text-lg font-extrabold text-[#ffbe55]" />
                </p>
                <div className="mt-4">
                  <Link href={sec.ctaLink || "/packages/singapore-skyline-sentosa"} className="btn-primary min-h-[40px] px-6 py-2 text-xs">
                    {sec.ctaText || "Book Now"}
                  </Link>
                </div>
                {/* Figma subtle bottom slider dots */}
                <div className="mt-6 flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-1.5 w-6 rounded-full bg-white" />
                  <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
                  <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
                  <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
                </div>
              </div>
            </div>
          </section>
        );

      case "popular-international": {
        const effectivePill = activePill === "All" && tag && tag !== "All" ? tag : activePill;
        const list = filterByTag(safePackages, effectivePill).slice(0, limit);
        return (
          <section key={sec.id} className="section-lavender py-14 md:py-16">
            <div className="container-vt">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-navy sm:text-2xl md:text-[26px]">
                    {renderTitleWithAccent(sec.title || "Popular International Packages", "International")}
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs text-gray-600 sm:text-sm">
                    {sec.subtitle || "Here are some famous tourist places around the world that are known for their historical significance, natural beauty, or cultural impact."}
                  </p>
                </div>
                <Link href={sec.ctaLink || "/packages"} className="text-xs font-semibold text-primary hover:underline">
                  {sec.ctaText || "View All"} →
                </Link>
              </div>

              <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2">
                {FILTER_PILLS.map((pill) => {
                  const active = activePill === pill.label;
                  return (
                    <button
                      key={pill.label}
                      type="button"
                      onClick={() => setActivePill(pill.label)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                        active
                          ? "border-primary bg-primary text-white shadow-pill"
                          : "border-[#e2e4ef] bg-white text-navy hover:border-primary hover:text-primary"
                      }`}
                    >
                      <FontAwesomeIcon
                        icon={pill.icon}
                        className={`h-3 w-3 ${active ? "text-white" : "text-primary"}`}
                        aria-hidden="true"
                      />
                      {pill.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {list.map((pkg) => (
                  <div key={pkg.slug} className="card-vt flex flex-col overflow-hidden">
                    <div className="relative h-44 overflow-hidden">
                      <img src={pkg.coverImage || "/images/figma/raw_20.png"} alt={pkg.title} className="h-full w-full object-cover" />
                      <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-navy shadow-sm">
                        <FontAwesomeIcon icon={faStar} className="h-2.5 w-2.5 text-[#f5b400]" aria-hidden="true" /> {pkg.ratingAvg ?? 4.8}
                      </div>
                      {/* Subtle image dots matching Figma */}
                      <div className="absolute bottom-2.5 left-3 flex items-center gap-1" aria-hidden="true">
                        <span className="h-1.5 w-3 rounded-full bg-white" />
                        <span className="h-1.5 w-1.5 rounded-full bg-white/55" />
                        <span className="h-1.5 w-1.5 rounded-full bg-white/55" />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="line-clamp-1 text-[14px] font-bold text-navy">{pkg.title}</h3>
                      <p className="mt-0.5 text-[11px] text-muted">{pkg.nights} Nights • {pkg.days} Days</p>
                      <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-gray-600">
                        <span className="inline-flex items-center gap-1">
                          <FontAwesomeIcon icon={faBuilding} className="h-3 w-3 text-primary" aria-hidden="true" />{" "}
                          {pkg.counts?.hotels || 2} Hotels
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FontAwesomeIcon icon={faCompass} className="h-3 w-3 text-primary" aria-hidden="true" />{" "}
                          {pkg.counts?.activities || 3} Activities
                        </span>
                      </div>
                      <div className="mt-auto flex items-center justify-between border-t border-[#f0f2f7] pt-3">
                        <div>
                          <Price amount={pkg.basePricePerPerson} className="text-[15px] font-extrabold text-navy" />
                          <span className="block text-[10px] text-muted">/Person</span>
                        </div>
                        <Link
                          href={`/packages/${pkg.slug}`}
                          className="rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-primary-hover"
                        >
                          View Package
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEnquiry(pkg.destinationName)}
                        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#eceef4] py-1.5 text-[11px] font-semibold text-primary transition hover:bg-peach"
                      >
                        <FontAwesomeIcon icon={faPhone} className="h-3 w-3" aria-hidden="true" /> Talk to a Travel Expert
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case "dual-promo":
        return (
          <section key={sec.id} className="container-vt py-10">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="relative h-60 overflow-hidden rounded-3xl shadow-card sm:h-64">
                <img src={sec.image || "/images/figma/raw_14.jpeg"} alt="Best Staycation Deals" className="h-full w-full object-cover" />
                <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-[#0b2a5b]/92 via-[#0b2a5b]/55 to-transparent p-7 text-white sm:p-9">
                  <p className="text-[11px] font-medium text-white/85">Enjoy these cool staycation promotions in Singapore</p>
                  <h3 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">
                    {sec.title || "Best Staycation Deals"}
                  </h3>
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide">
                    STARTING FROM <Price amount={52999} className="text-base font-extrabold text-[#ffbe55]" />
                  </p>
                  <Link href={sec.ctaLink || "/packages?destination=dubai"} className="btn-primary mt-4 w-fit min-h-[38px] px-5 py-2 text-xs">
                    {sec.ctaText || "See All Deals"} →
                  </Link>
                </div>
              </div>
              <div className="relative h-60 overflow-hidden rounded-3xl shadow-card sm:h-64">
                <img src="/images/figma/raw_6.png" alt="Activities in Dubai" className="h-full w-full object-cover" />
                <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-[#13294b]/92 via-[#13294b]/55 to-transparent p-7 text-white sm:p-9">
                  <p className="text-[11px] font-medium text-white/85">
                    {sec.subtitle || "Don't forget to check out these activities while you're here"}
                  </p>
                  <h3 className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">
                    All Time Favorite Activities in Dubai
                  </h3>
                  <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide">
                    STARTING FROM <Price amount={62983} className="text-base font-extrabold text-[#ffbe55]" />
                  </p>
                  <Link href="/packages?theme=adventure" className="btn-primary mt-4 w-fit min-h-[38px] px-5 py-2 text-xs">
                    See All Activities →
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );

      case "discover-europe":
        return (
          <section key={sec.id} className="container-vt py-8">
            <div className="discover-box relative rounded-3xl px-5 py-7 sm:px-8">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-navy sm:text-2xl">
                  {sec.title || "Discover Europe"}
                </h2>
                <button
                  type="button"
                  onClick={() => scrollRow(europeRef, 1)}
                  aria-label="Scroll Europe destinations"
                  className="hidden h-9 w-9 items-center justify-center rounded-full bg-primary text-white shadow-sm hover:bg-primary-hover sm:inline-flex"
                >
                  <FontAwesomeIcon icon={faChevronRight} className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div
                ref={europeRef}
                className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:gap-4 lg:overflow-visible"
              >
                {europeCircles.slice(0, Math.max(7, limit)).slice(0, 7).map((c) => (
                  <Link
                    key={c.name}
                    href={`/packages?destination=${c.slug}`}
                    className="group relative h-28 w-28 shrink-0 snap-start overflow-hidden rounded-full border-4 border-white shadow-card sm:h-32 sm:w-32 lg:aspect-square lg:h-auto lg:w-full"
                  >
                    <img
                      src={c.img}
                      alt={c.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                    <span className="absolute inset-x-2 bottom-3 text-center text-[11px] font-extrabold leading-tight text-white drop-shadow">
                      {c.name}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        );

      case "special-packages": {
        const specialPkgs = filterByTag(safePackages, tag).slice(0, Math.max(6, limit));
        return (
          <section key={sec.id} className="container-vt py-8">
            <div className="card-vt p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-navy sm:text-2xl">
                    {sec.title || "NIMO-Travels Special Packages"}
                  </h2>
                  <p className="mt-1 text-xs text-muted sm:text-sm">
                    {sec.subtitle || "We pride ourselves on offering unparalleled service and expertise, with a commitment to crafting unique and unforgettable travel experiences."}
                  </p>
                </div>
                <Link href={sec.ctaLink || "/packages"} className="text-xs font-semibold text-primary hover:underline">
                  {sec.ctaText || "View All"} →
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {specialPkgs.slice(0, 9).map((pkg) => (
                  <Link
                    key={pkg.slug}
                    href={`/packages/${pkg.slug}`}
                    className="group flex items-center gap-3.5 rounded-2xl border border-[#f0f2f7] p-2.5 transition hover:border-primary/40 hover:bg-peach/25"
                  >
                    <img
                      src={pkg.coverImage || "/images/figma/raw_20.png"}
                      alt={pkg.title}
                      className="h-16 w-20 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[13px] font-bold text-navy group-hover:text-primary">
                        {pkg.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {pkg.days} Days {pkg.nights} Nights
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-[10px] font-semibold text-gray-600">
                        <span className="inline-flex items-center gap-1">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-peach text-primary">
                            <FontAwesomeIcon icon={faBuilding} className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                          {pkg.hotelStarCategory || 4}★ Stay
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-peach text-primary">
                            <FontAwesomeIcon icon={faCar} className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                          Transfers
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-peach text-primary">
                            <FontAwesomeIcon icon={faCompass} className="h-2.5 w-2.5" aria-hidden="true" />
                          </span>
                          {pkg.counts?.activities || 3} Activities
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case "offer-row-3up":
        return (
          <section key={sec.id} className="container-vt py-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Card 1: Enjoy upto 60% OFF */}
              <Link
                href="/packages"
                className="group relative h-40 overflow-hidden rounded-2xl shadow-card sm:h-44"
              >
                <img
                  src="/images/figma/raw_20.png"
                  alt="Early bird offer"
                  className="h-full w-full object-cover object-right transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-[#eb662b] via-[#eb662b]/90 to-[#eb662b]/10 p-6 text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-white/95">Enjoy upto</p>
                  <p className="mt-1 text-3xl font-extrabold leading-none">60% OFF</p>
                  <p className="mt-1.5 text-[11px] font-medium text-white/90">On your Booking</p>
                </div>
              </Link>

              {/* Card 2: Exact Figma Turkey promo art (raw_10.png already has blue curve & icons) */}
              <Link
                href="/packages?destination=turkey"
                className="group relative h-40 overflow-hidden rounded-2xl shadow-card sm:h-44"
              >
                <img
                  src="/images/figma/raw_10.png"
                  alt="Turkey Tour"
                  className="h-full w-full object-cover object-right transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-y-0 left-0 flex w-[56%] flex-col justify-center p-5 text-white sm:p-6">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/95">20% Discount</p>
                  <p className="mt-1 text-[17px] font-extrabold leading-snug drop-shadow-sm sm:text-lg">
                    Are You Ready To Turkey Tour?
                  </p>
                </div>
              </Link>

              {/* Card 3: Discover The Wow Of Europe (Louvre) */}
              <Link
                href="/packages?destination=paris"
                className="group relative h-40 overflow-hidden rounded-2xl shadow-card sm:h-44"
              >
                <img
                  src="/images/figma/raw_8.png"
                  alt="Discover Europe"
                  className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-[#f8e1d4]/95 via-[#f8e1d4]/55 to-transparent p-6 text-navy">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">Discover The Wow</p>
                  <p className="mt-1 text-xl font-extrabold leading-tight">Of Europe</p>
                </div>
              </Link>
            </div>
          </section>
        );

      case "holidays-by-theme": {
        const cleanThemeTitle =
          String(sec.title || "Holidays")
            .replace(/\bexplore\b/gi, "")
            .replace(/\bby\s+theme\b/gi, "")
            .trim() || "Holidays";

        const getThemeIcon = (slugOrName: string) => {
          const s = String(slugOrName ?? "").toLowerCase();
          if (s.includes("honeymoon") || s.includes("romantic") || s.includes("couple")) return faHeart;
          if (s.includes("family") || s.includes("group")) return faUsers;
          if (s.includes("beach") || s.includes("island") || s.includes("coast")) return faUmbrellaBeach;
          return faMountainSun;
        };

        const countThemePackages = (slug: string, name: string) => {
          const kSlug = String(slug ?? "").toLowerCase();
          const kName = String(name ?? "").toLowerCase();
          return safePackages.filter((p) => {
            const themes = Array.isArray(p?.themes) ? p.themes : [];
            return themes.some((th: string) => {
              const v = String(th ?? "").toLowerCase();
              return (kSlug && v.includes(kSlug)) || (kName && kName.includes(v));
            });
          }).length;
        };

        return (
          <section key={sec.id} className="container-vt py-12">
            <div className="section-peach relative overflow-hidden rounded-3xl border border-[#f2dfd4]/80 px-5 pt-6 sm:px-8 md:px-10 md:pt-7">
              {/* Subtle soft radial glow behind the traveler */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-14 left-6 hidden h-80 w-80 rounded-full bg-gradient-to-tr from-[#ffd6be]/70 via-[#ffe8da]/50 to-transparent blur-2xl lg:block"
              />
              {/* Subtle dashed arc linking the traveler to the theme cards */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-10 left-[22%] hidden h-48 w-48 rounded-full border border-dashed border-primary/20 lg:block"
              />

              {/* Compact editorial header row — balanced above taller cards */}
              <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 pb-5">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary shadow-sm">
                    <FontAwesomeIcon icon={faCompass} className="h-3 w-3" aria-hidden="true" />
                    {sec.badge || "Explore"}
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-navy sm:text-3xl">
                    <span className="text-primary">{cleanThemeTitle}</span> by Theme
                  </h2>
                  <p className="mt-1 max-w-xl text-xs text-gray-600 sm:text-sm">
                    {sec.subtitle || "Handpicked international getaways crafted around the way you love to travel."}
                  </p>
                </div>
                <Link
                  href={sec.ctaLink || "/packages"}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-[#eb662b]/25 bg-white/95 px-4 py-2 text-xs font-bold text-navy shadow-sm transition hover:border-primary hover:bg-primary hover:text-white"
                >
                  {sec.ctaText || "View All Themes"}
                  <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>

              {/* Balanced 12-col content row: anchored portrait with floating badge + 4 rich cards */}
              <div className="relative z-10 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end lg:gap-4">
                <div className="pointer-events-none relative hidden select-none items-end justify-center lg:col-span-4 lg:flex">
                  {/* Soft circular studio backdrop */}
                  <div
                    aria-hidden="true"
                    className="absolute bottom-6 h-56 w-56 rounded-full bg-white/55 blur-[2px] xl:h-64 xl:w-64"
                  />
                  {/* Floating pill right above her outstretched left hand */}
                  <div className="hero-float-a absolute right-2 top-[28%] z-20 inline-flex items-center gap-2 rounded-2xl border border-white bg-white/95 px-3 py-2 shadow-card xl:right-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-peach text-primary">
                      <FontAwesomeIcon icon={faSuitcaseRolling} className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="text-left leading-tight">
                      <p className="text-[11px] font-extrabold text-navy">
                        {safePackages.length > 0 ? `${safePackages.length}+ Trips` : "Curated Trips"}
                      </p>
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-primary">
                        Pick your vibe
                      </p>
                    </div>
                  </div>
                  <img
                    src={sec.image || "/images/figma/raw_9.png"}
                    alt="Explore holidays by theme"
                    className="relative z-10 -mb-px h-[258px] w-full max-w-[420px] origin-bottom scale-110 object-contain object-bottom xl:h-[296px] xl:scale-[1.16]"
                  />
                </div>

                <div className="grid min-w-0 grid-cols-2 gap-3.5 pb-7 sm:grid-cols-4 sm:gap-4 lg:col-span-8 lg:pb-8">
                  {safeThemes.slice(0, Math.min(4, limit)).map((t) => {
                    const icon = getThemeIcon(`${t?.slug ?? ""} ${t?.name ?? ""}`);
                    const count = countThemePackages(t?.slug, t?.name);
                    return (
                      <Link
                        key={t.slug}
                        href={`/packages?theme=${t.slug}`}
                        className="group relative h-52 overflow-hidden rounded-2xl bg-navy shadow-card ring-1 ring-black/5 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:ring-2 hover:ring-primary/50 sm:h-56 lg:h-[268px]"
                      >
                        <img
                          src={sanitizePhoto(t.image, "/images/figma/raw_2.jpeg")}
                          alt={t.name}
                          className="h-full w-full object-cover object-[center_18%] transition duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-navy/92 via-navy/25 to-black/10" />

                        {/* Frosted theme icon badge */}
                        <span className="absolute left-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md transition group-hover:border-primary group-hover:bg-primary">
                          <FontAwesomeIcon icon={icon} className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>

                        {/* Live package count pill when matched */}
                        {count > 0 && (
                          <span className="absolute right-2.5 top-3.5 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                            {count} {count === 1 ? "Trip" : "Trips"}
                          </span>
                        )}

                        <div className="absolute inset-x-3 bottom-3.5 text-left text-white">
                          <p className="line-clamp-1 text-sm font-extrabold leading-tight drop-shadow">
                            {t.name}
                          </p>
                          <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/95 backdrop-blur-sm transition group-hover:bg-primary">
                            Explore
                            <FontAwesomeIcon
                              icon={faArrowRight}
                              className="h-2.5 w-2.5 transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        );
      }

      case "solo-travelers":
        return (
          <section key={sec.id} className="container-vt py-12">
            <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              {/* Left overlapping vertical video card matching Figma */}
              <div className="relative z-10 lg:col-span-4 lg:-mr-12">
                <button
                  type="button"
                  onClick={() => setVideoOpen(true)}
                  aria-label="Play Travel Tips by Rebecca video"
                  className="group relative block w-full overflow-hidden rounded-3xl text-left shadow-2xl"
                >
                  <img
                    src={sec.image || "/images/figma/raw_12.jpeg"}
                    alt="Travel tips by Rebecca"
                    className="h-[340px] w-full object-cover transition duration-500 group-hover:scale-105 sm:h-[380px]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-pill transition group-hover:scale-110">
                      <FontAwesomeIcon icon={faPlay} className="ml-0.5 h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="font-display absolute bottom-5 left-5 right-5 text-xl font-bold italic text-white">
                    Travel Tips By Rebecca
                  </p>
                </button>
                <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
                  <span className="h-1.5 w-6 rounded-full bg-primary" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d5dae6]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d5dae6]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d5dae6]" />
                </div>
              </div>

              {/* Right floating dark navy card */}
              <div className="rounded-3xl bg-navy p-7 text-white shadow-2xl sm:p-10 lg:col-span-8 lg:pl-20">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                  {sec.badge || "For Solo Travelers"}
                </p>
                <h2 className="font-display mt-2 text-2xl font-bold italic leading-snug sm:text-3xl md:text-[34px]">
                  {sec.title || "Discover the World, specially curated for you!"}
                </h2>
                <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-white/75 sm:text-sm">
                  {sec.subtitle || "Make the best of your solo journey with safe boutique stays, small-group experiences, and 24×7 travel concierge support."}
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { name: "Paris", tours: "118+ Tours", price: "₹46,999", img: "/images/figma/raw_2.jpeg", slug: "paris" },
                    { name: "Singapore", tours: "109+ Tours", price: "₹52,999", img: "/images/figma/raw_4.jpeg", slug: "singapore" },
                    { name: "Phuket", tours: "214+ Tours", price: "₹34,999", img: "/images/figma/raw_20.png", slug: "phuket" },
                  ]
                    .slice(0, Math.min(3, limit))
                    .map((c) => (
                      <Link
                        key={c.name}
                        href={`/packages?destination=${c.slug}`}
                        className="flex items-center gap-3 rounded-2xl bg-white p-2.5 text-navy shadow-card transition hover:-translate-y-0.5"
                      >
                        <img src={c.img} alt={c.name} className="h-14 w-14 shrink-0 rounded-full object-cover" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold">{c.name}</p>
                          <p className="text-[10px] text-muted">{c.tours}</p>
                          <p className="text-[10px] font-bold text-primary">From {c.price}</p>
                        </div>
                      </Link>
                    ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button type="button" onClick={() => openEnquiry("Solo Travel")} className="btn-primary min-h-[40px] px-6 text-xs">
                    {sec.ctaText || "Enquire Now"}
                  </button>
                  <span className="text-xs text-white/60">or</span>
                  <a href="tel:+911234578901" className="inline-flex items-center gap-2 text-xs font-bold text-white hover:text-primary sm:text-sm">
                    <FontAwesomeIcon icon={faPhone} className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> +91 12345 78901
                  </a>
                </div>
              </div>
            </div>
          </section>
        );

      case "activities-middle-east":
        return (
          <section key={sec.id} className="container-vt py-10">
            <h2 className="mb-5 text-xl font-extrabold text-navy sm:text-2xl">Popular Activities</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {safeActivities.slice(0, Math.min(6, limit)).map((act) => (
                <Link
                  key={act.name}
                  href="/packages?theme=adventure"
                  className="group relative h-40 overflow-hidden rounded-2xl shadow-card"
                >
                  <img
                    src={act.image || "/images/figma/raw_12.png"}
                    alt={act.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <div className="absolute inset-x-3 bottom-3 text-center text-white">
                    <p className="line-clamp-1 text-xs font-bold">{act.category || act.name}</p>
                    <p className="text-[10px] text-white/80">{act.city}</p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="discover-box relative mt-12 rounded-3xl px-5 py-7 sm:px-8">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-navy sm:text-2xl">
                  {sec.title || "Discover Middle East"}
                </h2>
                <button
                  type="button"
                  onClick={() => scrollRow(meRef, 1)}
                  aria-label="Scroll Middle East destinations"
                  className="hidden h-9 w-9 items-center justify-center rounded-full bg-primary text-white shadow-sm hover:bg-primary-hover sm:inline-flex"
                >
                  <FontAwesomeIcon icon={faChevronRight} className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div
                ref={meRef}
                className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:gap-4 lg:overflow-visible"
              >
                {middleEastCircles.slice(0, 7).map((c) => (
                  <Link
                    key={c.name}
                    href={`/packages?destination=${c.slug}`}
                    className="group relative h-28 w-28 shrink-0 snap-start overflow-hidden rounded-full border-4 border-white shadow-card sm:h-32 sm:w-32 lg:aspect-square lg:h-auto lg:w-full"
                  >
                    <img
                      src={c.img}
                      alt={c.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                    <span className="absolute inset-x-2 bottom-3 text-center text-[11px] font-extrabold leading-tight text-white drop-shadow">
                      {c.name}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        );

      case "why-choose-us":
        return (
          <section key={sec.id} className="container-vt py-12">
            <h2 className="text-xl font-extrabold text-navy sm:text-2xl md:text-[26px]">
              Why Choose <span className="brush-highlight text-lg sm:text-xl">NIMO-Travels</span>
            </h2>
            {sec.subtitle && <p className="mt-2 text-xs text-muted sm:text-sm">{sec.subtitle}</p>}
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { icon: "/svg/figma/ticket.svg", title: "Ultimate flexibility", desc: "You're in control, with free cancellation and payment options to satisfy any plan or budget." },
                { icon: "/svg/figma/balloon.svg", title: "Memorable experiences", desc: "Browse and book tours and activities so incredible, you'll want to tell your friends." },
                { icon: "/svg/figma/diamond.svg", title: "Quality at our core", desc: "High-quality standards. Verified stays. Thousands of happy international travelers." },
                { icon: "/svg/figma/medal.svg", title: "Award-winning support", desc: "New price? New plan? No problem. Our dedicated experts are here to help, 24/7." },
              ]
                .slice(0, limit)
                .map((item) => (
                  <div key={item.title} className="rounded-2xl p-4 transition hover:bg-[#fafbfe]">
                    <img src={item.icon} alt={item.title} className="h-14 w-14" />
                    <h3 className="mt-4 text-sm font-extrabold text-navy sm:text-[15px]">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-gray-600">{item.desc}</p>
                  </div>
                ))}
            </div>
          </section>
        );

      case "cta-banner":
        return (
          <section key={sec.id} className="container-vt py-6">
            <div className="grid grid-cols-1 overflow-hidden rounded-3xl bg-primary text-white shadow-card md:grid-cols-12">
              <div className="flex flex-col justify-center p-8 sm:p-11 md:col-span-6">
                <h3 className="text-2xl font-extrabold leading-tight sm:text-3xl">
                  {sec.title || "Lets Make Your Next Holiday Amazing"}
                </h3>
                <p className="mt-2 text-xs text-white/90 sm:text-sm">
                  {sec.subtitle || "Customize your multi-city route, pick dream stays, and get an instant quote."}
                </p>
                <div className="mt-6">
                  <Link
                    href={sec.ctaLink || "/plan-trip"}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-bold text-primary transition hover:bg-peach sm:text-sm"
                  >
                    {sec.ctaText || "Book Now"} <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <div className="md:col-span-6">
                <img
                  src={sanitizePhoto(sec.image, "/images/figma/raw_19.png")}
                  alt="Amazing holiday destination"
                  className="h-60 w-full object-cover md:h-full"
                />
              </div>
            </div>
          </section>
        );

      case "testimonials":
        return (
          <section key={sec.id} className="section-peach relative overflow-hidden py-16 md:py-20">
            {/* Decorative floating avatars matching Figma on desktop */}
            {FLOATING_AVATARS.map((av, i) => (
              <img
                key={i}
                src={av.src}
                alt=""
                aria-hidden="true"
                className={`pointer-events-none absolute hidden rounded-full border-4 border-white object-cover shadow-card lg:block ${av.pos}`}
              />
            ))}

            <div className="container-vt relative z-10 text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                {sec.badge || "Testimonials"}
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold text-navy md:text-[30px]">
                {sec.title || "Trusted by over 40,000 worldwide customer"}
              </h2>

              {activeTestimonial && (
                <div className="relative mx-auto mt-10 max-w-2xl rounded-3xl bg-white px-8 pb-12 pt-9 shadow-card sm:px-12">
                  <FontAwesomeIcon
                    icon={faQuoteLeft}
                    className="absolute left-6 top-6 h-6 w-6 text-primary/70"
                    aria-hidden="true"
                  />
                  <FontAwesomeIcon
                    icon={faQuoteRight}
                    className="absolute bottom-6 right-6 h-6 w-6 text-primary/70"
                    aria-hidden="true"
                  />

                  <p className="text-sm leading-relaxed text-gray-700 sm:text-base">
                    {activeTestimonial.quote}
                  </p>
                  <p className="mt-5 text-sm font-extrabold text-navy">{activeTestimonial.authorName}</p>
                  <p className="text-[11px] text-muted">{activeTestimonial.authorRole}</p>

                  {/* Bottom overlapping avatar */}
                  <img
                    src={activeTestimonial.avatar || "/images/figma/raw_1.jpeg"}
                    alt={activeTestimonial.authorName}
                    className="absolute -bottom-8 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full border-4 border-white object-cover shadow-card"
                  />

                  {safeTestimonials.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonialIdx((i) => (i - 1 + safeTestimonials.length) % safeTestimonials.length)
                        }
                        aria-label="Previous testimonial"
                        className="absolute left-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#eceef4] bg-white text-navy shadow hover:text-primary sm:-left-5"
                      >
                        <FontAwesomeIcon icon={faChevronLeft} className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTestimonialIdx((i) => (i + 1) % safeTestimonials.length)}
                        aria-label="Next testimonial"
                        className="absolute right-2 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#eceef4] bg-white text-navy shadow hover:text-primary sm:-right-5"
                      >
                        <FontAwesomeIcon icon={faChevronRight} className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              )}

              <div className="mt-12">
                <Link href="/testimonials" className="text-xs font-bold text-primary hover:underline">
                  View All →
                </Link>
              </div>
            </div>
          </section>
        );

      case "travel-logs":
        return (
          <section key={sec.id} className="container-vt py-14">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-navy sm:text-2xl md:text-[26px]">
                  {sec.title || "Travel Log Articles"}
                </h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  {sec.subtitle || "Stories, itineraries, and insider tips for your next adventure."}
                </p>
              </div>
              <Link href={sec.ctaLink || "/blogs"} className="text-xs font-semibold text-primary hover:underline">
                {sec.ctaText || "View All"} →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {safeBlogs.slice(0, limit).map((blog) => (
                <Link
                  key={blog.slug}
                  href={`/blogs/${blog.slug}`}
                  className="group relative h-64 overflow-hidden rounded-2xl shadow-card sm:h-72"
                >
                  <img
                    src={blog.coverImage || "/images/figma/raw_11.png"}
                    alt={blog.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[10px] font-bold text-navy shadow">
                    {blog.category}
                  </span>
                  <div className="absolute inset-x-4 bottom-4 text-white">
                    <p className="text-[10px] font-medium text-white/80">
                      {blog.publishedAt} • By {blog.authorName}
                    </p>
                    <h3 className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug sm:text-[15px]">
                      {blog.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case "instagram-feed":
        return (
          <InstagramFeedSection
            key={sec.id}
            title={sec.title || "Follow Our Journeys on Instagram"}
            subtitle={sec.subtitle}
            badge={sec.badge}
            ctaText={sec.ctaText || "Follow Us"}
            ctaLink={sec.ctaLink}
            limit={Math.min(12, Math.max(2, limit))}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="overflow-x-hidden bg-white">
      {orderedSections.map((sec) => renderSection(sec))}

      {/* Travel Tips Video Preview Modal */}
      {videoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setVideoOpen(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-3xl bg-navy text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-navy-border px-6 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">Solo Travel Guide</p>
                <h3 className="text-base font-bold">Travel Tips By Rebecca</h3>
              </div>
              <button
                type="button"
                onClick={() => setVideoOpen(false)}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold hover:bg-white/20"
              >
                Close
              </button>
            </div>
            <div className="relative aspect-video bg-black">
              <img
                src="/images/figma/raw_12.jpeg"
                alt="Travel Tips preview"
                className="h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 p-6 text-center">
                <p className="max-w-md text-sm font-medium text-white/95">
                  Top 5 solo travel tips: pack light, choose central boutique stays, keep digital passport copies in My Bookings, and book verified airport transfers ahead of arrival.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setVideoOpen(false);
                    openEnquiry("Solo Travel");
                  }}
                  className="btn-primary mt-5"
                >
                  Plan a Solo Trip
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
