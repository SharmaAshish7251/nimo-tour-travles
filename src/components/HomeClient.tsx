"use client";

import { useMemo, useState } from "react";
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
  faUtensils,
  faCompass,
  faQuoteLeft,
} from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";
import { Price } from "@/components/Price";

interface HomeProps {
  data: {
    destinations: any[];
    themes: any[];
    packages: any[];
    blogs: any[];
    testimonials: any[];
    activities: any[];
  };
}

const FILTER_PILLS = ["All", "Dubai", "Thailand", "Paris", "Singapore", "Turkey", "Norway"];

export function HomeClient({ data }: HomeProps) {
  const router = useRouter();
  const { openEnquiry } = useApp();
  const [searchDest, setSearchDest] = useState("");
  const [searchDates, setSearchDates] = useState("");
  const [activePill, setActivePill] = useState("All");
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [videoOpen, setVideoOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchDest.trim()) params.set("q", searchDest.trim());
    router.push(`/packages?${params.toString()}`);
  };

  const popularFiltered = useMemo(() => {
    const safePkgs = Array.isArray(data?.packages) ? data.packages : [];
    if (activePill === "All") return safePkgs.slice(0, 4);
    const needle = activePill.toLowerCase();
    return safePkgs
      .filter(
        (p) =>
          (p?.destinationName ?? "").toLowerCase().includes(needle) ||
          (p?.cityBreakdown ?? []).some((c: string) => (c ?? "").toLowerCase().includes(needle))
      )
      .slice(0, 4);
  }, [activePill, data?.packages]);

  const activeTestimonial = useMemo(() => {
    const list = Array.isArray(data?.testimonials) ? data.testimonials : [];
    return list[testimonialIdx] ?? list[0] ?? null;
  }, [data?.testimonials, testimonialIdx]);

  const trendingCards = [
    { name: "Melbourne", tours: "100+ Tours", img: "/images/figma/raw_11.png", slug: "norway" },
    { name: "Paris", tours: "118+ Tours", img: "/images/figma/raw_2.jpeg", slug: "paris" },
    { name: "Phuket", tours: "214+ Tours", img: "/images/figma/raw_20.png", slug: "phuket" },
    { name: "London", tours: "96+ Tours", img: "/images/figma/raw_15.jpeg", slug: "london" },
    { name: "Dubai", tours: "142+ Tours", img: "/images/figma/raw_5.jpeg", slug: "dubai" },
    { name: "Singapore", tours: "109+ Tours", img: "/images/figma/raw_4.jpeg", slug: "singapore" },
  ];

  const europeCircles = [
    { name: "United Kingdom", img: "/images/figma/raw_15.jpeg", slug: "london" },
    { name: "France", img: "/images/figma/raw_2.jpeg", slug: "paris" },
    { name: "Norway", img: "/images/figma/raw_11.png", slug: "norway" },
    { name: "Paris Louvre", img: "/images/figma/raw_8.png", slug: "paris" },
    { name: "Turkey", img: "/images/figma/raw_10.png", slug: "turkey" },
    { name: "Dubai", img: "/images/figma/raw_5.jpeg", slug: "dubai" },
    { name: "Thailand", img: "/images/figma/raw_20.png", slug: "phuket" },
  ];

  const middleEastCircles = [
    { name: "Dubai", img: "/images/figma/raw_5.jpeg", slug: "dubai" },
    { name: "Abu Dhabi", img: "/images/figma/raw_16.jpeg", slug: "abu-dhabi" },
    { name: "Cappadocia", img: "/images/figma/raw_10.png", slug: "turkey" },
    { name: "Marina Bay", img: "/images/figma/raw_4.jpeg", slug: "singapore" },
    { name: "Desert Safari", img: "/images/figma/raw_6.png", slug: "dubai" },
    { name: "Burj Skyline", img: "/images/figma/raw_14.jpeg", slug: "dubai" },
    { name: "Phuket", img: "/images/figma/raw_19.png", slug: "phuket" },
  ];

  return (
    <div className="bg-white">
      {/* 1. HERO SECTION (uses exact Figma raw_18.png wash) */}
      <section className="relative overflow-hidden pb-14 pt-12 md:pt-20">
        <img
          src="/images/figma/raw_18.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
        />
        <div className="container-vt relative z-10 text-center">
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-[1.12] tracking-tight text-navy sm:text-5xl md:text-[58px]">
            Discover the World,
            <br />
            <span className="text-[#eb662b]">Effortlessly!</span>
          </h1>

          {/* Floating Pill Search Bar (exact Figma Home-4) */}
          <form
            onSubmit={handleSearch}
            className="mx-auto mt-8 flex max-w-[680px] flex-col items-stretch gap-2 rounded-3xl border border-[#eceef4] bg-white p-2.5 shadow-search sm:flex-row sm:items-center sm:rounded-full"
          >
            <div className="flex flex-1 items-center gap-3 px-4 py-2 text-left">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-peach text-primary">
                <FontAwesomeIcon icon={faLocationDot} className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-navy">Where</p>
                <input
                  value={searchDest}
                  onChange={(e) => setSearchDest(e.target.value)}
                  placeholder="Search destinations"
                  className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-muted"
                />
              </div>
            </div>

            <div className="hidden h-9 w-px bg-[#eceef4] sm:block" />

            <div className="flex flex-1 items-center gap-3 px-4 py-2 text-left">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-peach text-primary">
                <FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-navy">When</p>
                <input
                  value={searchDates}
                  onChange={(e) => setSearchDates(e.target.value)}
                  placeholder="February 05 ~ March 14"
                  className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-muted"
                />
              </div>
            </div>

            <button
              type="submit"
              aria-label="Search packages"
              className="flex h-12 w-full shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-pill transition hover:bg-primary-hover sm:w-12"
            >
              <FontAwesomeIcon icon={faMagnifyingGlass} className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>

          {/* Social Proof Strip */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-gray-600">
            <div className="flex -space-x-2">
              {["/images/figma/raw_1.jpeg", "/images/figma/raw_13.jpeg", "/images/figma/raw_12.jpeg"].map(
                (src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt="Traveler"
                    className="h-7 w-7 rounded-full border-2 border-white object-cover"
                  />
                )
              )}
            </div>
            <span className="font-semibold text-navy">20k+ Happy Customers</span>
            <span className="text-gray-300">|</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 shadow-sm">
              <FontAwesomeIcon icon={faStar} className="h-3.5 w-3.5 text-[#00b67a]" aria-hidden="true" />
              <strong className="text-navy">Trustpilot</strong> 4.8/5
            </span>
          </div>
        </div>

        {/* 2. TRENDING DESTINATIONS */}
        <div className="container-vt relative z-10 mt-14">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy md:text-xl">
              ↗ Trending Destinations
            </h2>
            <Link href="/packages" className="text-xs font-semibold text-primary hover:underline">
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {trendingCards.map((d) => (
              <Link
                key={d.name}
                href={`/packages?destination=${d.slug}`}
                className="group relative h-[270px] overflow-hidden rounded-2xl shadow-card"
              >
                <img
                  src={d.img}
                  alt={d.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-center text-white">
                  <p className="text-lg font-bold tracking-wide">{d.name}</p>
                  <p className="mt-0.5 text-[11px] text-white/80">{d.tours}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. BEST OFFERS EXCLUSIVELY FOR YOU */}
      <section className="container-vt py-12">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-navy md:text-[28px]">
              Best Offers Exclusively For You
            </h2>
            <p className="mt-1 text-sm text-muted">Save extra with our exclusive curated deals!</p>
          </div>
          <Link href="/packages" className="hidden text-sm font-semibold text-primary hover:underline sm:inline">
            See all offers →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.packages.slice(0, 4).map((pkg) => (
            <div key={pkg.slug} className="card-vt group overflow-hidden transition hover:-translate-y-1">
              <div className="relative h-48 overflow-hidden">
                <img
                  src={pkg.coverImage}
                  alt={pkg.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {pkg.discountPercent > 0 && (
                  <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-white">
                    {pkg.discountPercent}% OFF
                  </span>
                )}
              </div>
              <div className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {pkg.destinationName}
                </p>
                <h3 className="mt-1 line-clamp-2 text-[15px] font-bold text-navy">
                  {pkg.title}
                </h3>
                <p className="mt-2 text-xs text-muted">
                  From <Price amount={pkg.basePricePerPerson} className="font-bold text-primary" /> /Person
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[#f0f2f7] pt-3">
                  <span className="text-xs font-medium text-gray-600">
                    {pkg.days} Days • {pkg.nights} Nights
                  </span>
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-primary-hover"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 4. FULL-WIDTH FEATURED SINGAPORE BANNER */}
        <div className="relative mt-12 overflow-hidden rounded-3xl shadow-card">
          <img
            src="/images/figma/raw_4.jpeg"
            alt="Singapore skyline"
            className="h-[290px] w-full object-cover sm:h-[340px]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy/95 via-navy/65 to-transparent" />
          <div className="absolute inset-y-0 left-0 flex flex-col justify-center p-8 text-white sm:p-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Vacay Thrills Special
            </p>
            <h2 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
              SINGAPORE
            </h2>
            <p className="mt-2 max-w-md text-xs font-semibold uppercase tracking-[0.18em] text-white/80 sm:text-sm">
              The Heart of Unexplored Hidden Gems
            </p>
            <p className="mt-4 text-sm text-white/80">
              STARTING FROM{" "}
              <Price amount={62983} className="text-xl font-extrabold text-[#ff9f50]" />
            </p>
            <div className="mt-5">
              <Link href="/packages/singapore-skyline-sentosa" className="btn-primary">
                Book Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. POPULAR INTERNATIONAL PACKAGES (Lavender wave tint + Filter Pills) */}
      <section className="section-lavender py-16">
        <div className="container-vt">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-navy md:text-[28px]">
                Popular <span className="text-primary">International</span> Packages
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Curated global escapes loved by thousands of travelers for unforgettable moments.
              </p>
            </div>
            <Link href="/packages" className="text-sm font-semibold text-primary hover:underline">
              View All →
            </Link>
          </div>

          {/* Pill Tabs */}
          <div className="no-scrollbar mt-6 flex gap-2.5 overflow-x-auto pb-2">
            {FILTER_PILLS.map((pill) => {
              const active = activePill === pill;
              return (
                <button
                  key={pill}
                  onClick={() => setActivePill(pill)}
                  className={`shrink-0 rounded-full border px-5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-primary bg-primary text-white shadow-pill"
                      : "border-[#e2e4ef] bg-white text-navy hover:border-primary hover:text-primary"
                  }`}
                >
                  {pill}
                </button>
              );
            })}
          </div>

          {/* Package Cards */}
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(popularFiltered.length ? popularFiltered : data.packages.slice(0, 4)).map((pkg) => (
              <div key={pkg.slug} className="card-vt overflow-hidden">
                <div className="relative h-48">
                  <img src={pkg.coverImage} alt={pkg.title} className="h-full w-full object-cover" />
                  <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-navy">
                    <FontAwesomeIcon icon={faStar} className="h-3 w-3 text-[#f5b400]" aria-hidden="true" /> {pkg.ratingAvg}
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="line-clamp-1 text-[15px] font-bold text-navy">{pkg.title}</h3>
                  <p className="mt-0.5 text-xs text-muted">{pkg.nights} Nights • {pkg.days} Days</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-gray-600">
                    <span className="inline-flex items-center gap-1"><FontAwesomeIcon icon={faBuilding} className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> {pkg.counts?.hotels || 2} Hotels</span>
                    <span className="inline-flex items-center gap-1"><FontAwesomeIcon icon={faCompass} className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> {pkg.counts?.activities || 3} Activities</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#f0f2f7] pt-3">
                    <div>
                      <Price amount={pkg.basePricePerPerson} className="text-base font-extrabold text-navy" />
                      <span className="block text-[10px] text-muted">per person</span>
                    </div>
                    <Link
                      href={`/packages/${pkg.slug}`}
                      className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                    >
                      View Package
                    </Link>
                  </div>
                  <button
                    onClick={() => openEnquiry(pkg.destinationName)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#eceef4] py-1.5 text-[11px] font-semibold text-primary hover:bg-peach"
                  >
                    <FontAwesomeIcon icon={faPhone} className="h-3 w-3" aria-hidden="true" /> Talk to a Travel Expert
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. DUAL PROMO CARDS */}
      <section className="container-vt py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="relative h-64 overflow-hidden rounded-3xl shadow-card">
            <img src="/images/figma/raw_14.jpeg" alt="Best Staycation Deals" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0b2a5b]/90 via-[#0b2a5b]/55 to-transparent p-8 flex flex-col justify-center text-white">
              <p className="text-xs font-medium text-white/80">Enjoy these cool staycation promotions</p>
              <h3 className="mt-1 text-2xl font-extrabold sm:text-3xl">Best Staycation Deals</h3>
              <p className="mt-2 text-xs">STARTING FROM <Price amount={52999} className="text-base font-bold text-[#ffbe55]" /></p>
              <Link href="/packages?destination=dubai" className="btn-primary mt-4 w-fit px-5 py-2 text-xs">See All Deals →</Link>
            </div>
          </div>

          <div className="relative h-64 overflow-hidden rounded-3xl shadow-card">
            <img src="/images/figma/raw_6.png" alt="Activities in Dubai" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#13294b]/90 via-[#13294b]/55 to-transparent p-8 flex flex-col justify-center text-white">
              <p className="text-xs font-medium text-white/80">Don&apos;t forget to check out these adventures</p>
              <h3 className="mt-1 text-2xl font-extrabold sm:text-3xl">All Time Favorite Activities in Dubai</h3>
              <p className="mt-2 text-xs">STARTING FROM <Price amount={4800} className="text-base font-bold text-[#ffbe55]" /></p>
              <Link href="/packages?theme=adventure" className="btn-primary mt-4 w-fit px-5 py-2 text-xs">See All Activities →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. DISCOVER EUROPE (Circular Carousel) */}
      <section className="container-vt py-10">
        <h2 className="mb-6 text-2xl font-extrabold text-navy">Discover Europe</h2>
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-7">
          {europeCircles.map((c) => (
            <Link key={c.name} href={`/packages?destination=${c.slug}`} className="group flex flex-col items-center gap-2.5 text-center">
              <div className="relative h-24 w-24 overflow-hidden rounded-full border-4 border-white shadow-card sm:h-28 sm:w-28">
                <img src={c.img} alt={c.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-110" />
              </div>
              <span className="text-xs font-bold text-navy group-hover:text-primary">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 8. VACAY THRILLS SPECIAL PACKAGES (3x3 Compact Grid) */}
      <section className="container-vt py-12">
        <div className="card-vt p-6 sm:p-8">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-navy">Vacay Thrills Special Packages</h2>
              <p className="mt-1 text-sm text-muted">Hand-crafted itineraries with verified stays and unbeatable value.</p>
            </div>
            <Link href="/packages" className="text-sm font-semibold text-primary hover:underline">View All →</Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.packages.slice(0, 6).map((pkg) => (
              <Link
                key={pkg.slug}
                href={`/packages/${pkg.slug}`}
                className="flex items-center gap-3.5 rounded-2xl border border-[#f0f2f7] p-3 transition hover:border-primary/40 hover:bg-peach/30"
              >
                <img src={pkg.coverImage} alt={pkg.title} className="h-20 w-24 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-navy">{pkg.title}</h3>
                  <p className="mt-0.5 text-xs text-muted">{pkg.days} Days • {pkg.nights} Nights</p>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] font-medium text-gray-600">
                    <span className="inline-flex items-center gap-1"><FontAwesomeIcon icon={faBuilding} className="h-3 w-3 text-primary" aria-hidden="true" /> {pkg.hotelStarCategory}★ Stay</span>
                    <span className="inline-flex items-center gap-1"><FontAwesomeIcon icon={faCar} className="h-3 w-3 text-primary" aria-hidden="true" /> Transfers</span>
                    <span className="inline-flex items-center gap-1"><FontAwesomeIcon icon={faUtensils} className="h-3 w-3 text-primary" aria-hidden="true" /> Meals</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. 3-UP OFFER BANNER ROW */}
      <section className="container-vt py-4">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Link href="/packages" className="relative h-40 overflow-hidden rounded-2xl bg-gradient-to-r from-[#ff7a2f] to-[#eb662b] p-6 text-white shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/85">Enjoy upto</p>
            <p className="mt-1 text-3xl font-extrabold">60% OFF</p>
            <p className="mt-0.5 text-xs text-white/90">On your early bird booking</p>
          </Link>
          <Link href="/packages?destination=turkey" className="relative h-40 overflow-hidden rounded-2xl shadow-card">
            <img src="/images/figma/raw_10.png" alt="Turkey Tour" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-[#1a2b5c]/35 p-5 flex flex-col justify-center text-white">
              <p className="text-[11px] font-bold uppercase tracking-wider">20% Discount</p>
              <p className="mt-1 max-w-[160px] text-lg font-extrabold leading-tight">Are You Ready To Turkey Tour?</p>
            </div>
          </Link>
          <Link href="/packages?destination=paris" className="relative h-40 overflow-hidden rounded-2xl shadow-card">
            <img src="/images/figma/raw_8.png" alt="Discover Europe" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-navy/85 to-transparent p-6 flex flex-col justify-center text-white">
              <p className="text-xs font-semibold text-[#ffbe55]">New Season</p>
              <p className="mt-1 text-xl font-extrabold leading-tight">Discover The Wow<br />Of Europe</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 10. EXPLORE HOLIDAYS BY THEME (uses exact Figma cutout raw_9.png) */}
      <section className="container-vt py-14">
        <div className="section-peach overflow-hidden rounded-3xl px-6 pt-8 md:px-10">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="flex flex-col items-center gap-3 text-center lg:col-span-4 lg:flex-row lg:text-left">
              <img
                src="/images/figma/raw_9.png"
                alt="Explore holidays"
                className="h-44 w-auto object-contain lg:h-52"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-muted">Explore</p>
                <h2 className="text-2xl font-extrabold leading-tight text-primary">
                  HOLIDAYS<br />
                  <span className="text-navy">BY THEME</span>
                </h2>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 pb-8 sm:grid-cols-4 lg:col-span-8">
              {data.themes.slice(0, 4).map((t) => (
                <Link
                  key={t.slug}
                  href={`/packages?theme=${t.slug}`}
                  className="group relative h-44 overflow-hidden rounded-2xl shadow-card"
                >
                  <img src={t.image} alt={t.name} className="h-full w-full object-cover transition group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/85 via-transparent to-transparent" />
                  <p className="absolute inset-x-3 bottom-3 text-xs font-bold text-white">{t.name}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 11. FOR SOLO TRAVELERS (Dark Navy Split Band — exact Figma raw_12.jpeg) */}
      <section className="bg-navy py-16 text-white">
        <div className="container-vt">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <button
                type="button"
                onClick={() => setVideoOpen(true)}
                aria-label="Play Travel Tips by Rebecca video"
                className="group relative block w-full overflow-hidden rounded-3xl text-left shadow-2xl"
              >
                <img
                  src="/images/figma/raw_12.jpeg"
                  alt="Travel tips by Rebecca"
                  className="h-[380px] w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white shadow-pill transition group-hover:scale-110">
                    <FontAwesomeIcon icon={faPlay} className="ml-1 h-6 w-6" aria-hidden="true" />
                  </div>
                </div>
                <p className="absolute bottom-5 left-5 text-lg font-extrabold italic">
                  Travel Tips By Rebecca
                </p>
              </button>
            </div>

            <div className="lg:col-span-8">
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                For Solo Travelers
              </p>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                Discover the World, specially curated for you!
              </h2>
              <p className="mt-3 max-w-xl text-sm text-white/70">
                Handpicked solo-friendly journeys with safe boutique stays, small-group excursions,
                and 24×7 travel concierge right in your pocket.
              </p>

              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  { name: "Paris", tours: "118 Tours", img: "/images/figma/raw_2.jpeg", slug: "paris" },
                  { name: "Singapore", tours: "109 Tours", img: "/images/figma/raw_4.jpeg", slug: "singapore" },
                  { name: "Phuket", tours: "214 Tours", img: "/images/figma/raw_20.png", slug: "phuket" },
                ].map((c) => (
                  <Link
                    key={c.name}
                    href={`/packages?destination=${c.slug}`}
                    className="flex items-center gap-3 rounded-2xl bg-white p-3 text-navy transition hover:-translate-y-0.5"
                  >
                    <img src={c.img} alt={c.name} className="h-16 w-16 rounded-full object-cover" />
                    <div>
                      <p className="font-bold">{c.name}</p>
                      <p className="text-xs text-muted">{c.tours}</p>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button onClick={() => openEnquiry("Solo Travel")} className="btn-primary">
                  Enquire Now
                </button>
                <span className="text-sm text-white/60">or</span>
                <a href="tel:+911234578901" className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-primary">
                  <FontAwesomeIcon icon={faPhone} className="h-4 w-4 text-primary" aria-hidden="true" /> +91 12345 78901
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 12. POPULAR ACTIVITIES & DISCOVER MIDDLE EAST */}
      <section className="container-vt py-14">
        <h2 className="mb-6 text-2xl font-extrabold text-navy">Popular Activities</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {data.activities.slice(0, 6).map((act) => (
            <Link key={act.name} href="/packages?theme=adventure" className="group relative h-44 overflow-hidden rounded-2xl shadow-card">
              <img src={act.image} alt={act.name} className="h-full w-full object-cover transition group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute inset-x-3 bottom-3 text-white">
                <p className="line-clamp-1 text-xs font-bold">{act.category}</p>
                <p className="text-[10px] text-white/75">{act.city}</p>
              </div>
            </Link>
          ))}
        </div>

        <h2 className="mb-6 mt-14 text-2xl font-extrabold text-navy">Discover Middle East</h2>
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-7">
          {middleEastCircles.map((c) => (
            <Link key={c.name} href={`/packages?destination=${c.slug}`} className="group flex flex-col items-center gap-2.5 text-center">
              <div className="relative h-24 w-24 overflow-hidden rounded-full border-4 border-white shadow-card sm:h-28 sm:w-28">
                <img src={c.img} alt={c.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-110" />
              </div>
              <span className="text-xs font-bold text-navy group-hover:text-primary">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 13. WHY CHOOSE VACAY THRILLS (uses exact Figma SVGs!) */}
      <section className="container-vt py-12">
        <h2 className="text-2xl font-extrabold text-navy md:text-[28px]">
          Why Choose <span className="rounded-lg bg-primary px-3 py-0.5 text-white">Vacay Thrills</span>
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "/svg/figma/ticket.svg", title: "Ultimate flexibility", desc: "You're in control, with free cancellation and payment options to satisfy any plan or budget." },
            { icon: "/svg/figma/balloon.svg", title: "Memorable experiences", desc: "Browse and book tours and activities so incredible, you'll want to tell your friends." },
            { icon: "/svg/figma/diamond.svg", title: "Quality at our core", desc: "High-quality standards. Verified stays. Thousands of happy international travelers." },
            { icon: "/svg/figma/medal.svg", title: "Award-winning support", desc: "New price? New plan? No problem. Our dedicated experts are here to help, 24/7." },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-[#f0f2f7] bg-white p-6 transition hover:shadow-card">
              <img src={item.icon} alt={item.title} className="h-14 w-14" />
              <h3 className="mt-4 text-base font-bold text-navy">{item.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* 14. CTA BANNER */}
        <div className="mt-12 grid grid-cols-1 overflow-hidden rounded-3xl bg-primary text-white shadow-card md:grid-cols-2">
          <div className="flex flex-col justify-center p-8 sm:p-12">
            <h3 className="text-2xl font-extrabold sm:text-3xl">
              Lets Make Your Next Holiday Amazing
            </h3>
            <p className="mt-2 text-sm text-white/85">
              Customize your multi-city route, pick dream stays, and get an instant quote.
            </p>
            <div className="mt-6">
              <Link href="/plan-trip" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-primary transition hover:bg-peach">
                Plan Your Trip <FontAwesomeIcon icon={faArrowRight} className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <img
            src="/images/figma/raw_19.png"
            alt="Amazing holiday"
            className="h-60 w-full object-cover md:h-full"
          />
        </div>
      </section>

      {/* 15. TESTIMONIALS */}
      <section className="section-peach py-16">
        <div className="container-vt text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Testimonials</p>
          <h2 className="mt-1 text-2xl font-extrabold text-navy md:text-3xl">
            Trusted by over 40,000 worldwide customers
          </h2>

          {activeTestimonial && (
            <div className="relative mx-auto mt-10 max-w-2xl rounded-3xl bg-white p-8 shadow-card sm:p-10">
              <FontAwesomeIcon icon={faQuoteLeft} className="mx-auto mb-3 h-8 w-8 text-primary/30" aria-hidden="true" />
              <p className="text-base leading-relaxed text-gray-700">
                &ldquo;{activeTestimonial.quote}&rdquo;
              </p>
              <div className="mt-6 flex flex-col items-center">
                <img
                  src={activeTestimonial.avatar || "/images/figma/raw_1.jpeg"}
                  alt={activeTestimonial.authorName}
                  className="h-14 w-14 rounded-full object-cover ring-4 ring-peach"
                />
                <p className="mt-3 text-sm font-bold text-navy">{activeTestimonial.authorName}</p>
                <p className="text-xs text-muted">{activeTestimonial.authorRole}</p>
              </div>
              <button
                onClick={() =>
                  setTestimonialIdx((i) => (i - 1 + data.testimonials.length) % data.testimonials.length)
                }
                aria-label="Previous testimonial"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-[#eceef4] bg-white p-2 shadow hover:text-primary sm:-left-5"
              >
                <FontAwesomeIcon icon={faChevronLeft} className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                onClick={() => setTestimonialIdx((i) => (i + 1) % data.testimonials.length)}
                aria-label="Next testimonial"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-[#eceef4] bg-white p-2 shadow hover:text-primary sm:-right-5"
              >
                <FontAwesomeIcon icon={faChevronRight} className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 16. TRAVEL LOG ARTICLES */}
      <section className="container-vt py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-navy md:text-[28px]">Travel Log Articles</h2>
            <p className="mt-1 text-sm text-muted">Stories, itineraries, and insider tips for your next adventure.</p>
          </div>
          <Link href="/blogs" className="text-sm font-semibold text-primary hover:underline">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {data.blogs.map((blog) => (
            <Link key={blog.slug} href={`/blogs/${blog.slug}`} className="card-vt group overflow-hidden">
              <div className="relative h-56 overflow-hidden">
                <img
                  src={blog.coverImage}
                  alt={blog.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-navy shadow">
                  {blog.category}
                </span>
              </div>
              <div className="p-5">
                <p className="text-[11px] text-muted">
                  {blog.publishedAt} • By {blog.authorName}
                </p>
                <h3 className="mt-2 line-clamp-2 text-base font-bold text-navy group-hover:text-primary">
                  {blog.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs text-gray-600">{blog.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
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
                  onClick={() => { setVideoOpen(false); openEnquiry("Solo Travel"); }}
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
