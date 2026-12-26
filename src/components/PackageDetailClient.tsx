"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBuilding,
  faCar,
  faUtensils,
  faCompass,
  faCheck,
  faXmark,
  faShareNodes,
  faStar,
  faCalendarDays,
  faLocationDot,
} from "@fortawesome/free-solid-svg-icons";
import { Price } from "@/components/Price";
import { useApp } from "@/components/AppProvider";

export function PackageDetailClient({
  pkg,
  reviews,
}: {
  pkg: any;
  reviews: any[];
}) {
  const router = useRouter();
  const { user, showToast, openEnquiry } = useApp();
  const [activeTab, setActiveTab] = useState<"itinerary" | "overview" | "reviews" | "terms">("itinerary");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState<number>(pkg?.itineraryDays?.[0]?.dayNumber ?? 1);
  const [reviewList, setReviewList] = useState<any[]>(Array.isArray(reviews) ? reviews : []);
  const [revName, setRevName] = useState(user?.name ?? "");
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revSubmitting, setRevSubmitting] = useState(false);

  // Scroll-spy: automatically highlight active day in the left timeline while scrolling
  useEffect(() => {
    if (activeTab !== "itinerary") return;
    const days: any[] = Array.isArray(pkg?.itineraryDays) ? pkg.itineraryDays : [];
    if (days.length === 0) return;

    let rafId = 0;
    const updateActiveDay = () => {
      const triggerY = 190; // just below sticky navbar
      let currentDay = days[0]?.dayNumber ?? 1;

      for (const day of days) {
        const el = document.getElementById(`day-card-${day?.dayNumber}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerY) {
          currentDay = day.dayNumber;
        }
      }

      // If user scrolled to the very bottom, highlight the final day
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        currentDay = days[days.length - 1]?.dayNumber ?? currentDay;
      }

      setActiveDay((prev) => (prev === currentDay ? prev : currentDay));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateActiveDay);
    };

    updateActiveDay();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [activeTab, pkg?.itineraryDays]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    setRevSubmitting(true);
    try {
      const res = await fetch(`/api/packages/${pkg?.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: revName.trim(),
          title: revTitle.trim() || "Wonderful holiday!",
          comment: revComment.trim(),
          rating: revRating,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.review) {
        setReviewList((prev) => [data.review, ...prev]);
        setRevTitle("");
        setRevComment("");
        showToast("Thank you! Your review has been posted.");
      } else {
        showToast(data?.error || "Could not submit review", "error");
      }
    } catch {
      showToast("Network error submitting review", "error");
    } finally {
      setRevSubmitting(false);
    }
  };

  const handleBook = async () => {
    setBookingLoading(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageSlug: pkg.slug,
          title: pkg.title,
          subtitle: pkg.routeSummary,
          routeSummary: pkg.routeSummary,
          coverImage: pkg.coverImage,
          nights: pkg.nights,
          days: pkg.days,
          totalPriceBase: pkg.basePricePerPerson * 2,
          customerName: user?.name || "Ajay Khanna",
          customerEmail: user?.email || "ajay@example.com",
          itineraryDays: pkg.itineraryDays,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Booking created! Ref: ${data.booking?.referenceCode}`);
        router.push("/account/bookings");
      }
    } finally {
      setBookingLoading(false);
    }
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast("Package link copied to clipboard!");
  };

  const gallery = pkg.gallery?.length ? pkg.gallery : [pkg.coverImage];

  return (
    <div className="bg-[#f8f9fc] pb-20">
      {/* Header wash */}
      <div className="hero-wash border-b border-[#eceef4] py-8">
        <div className="container-vt">
          <p className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
            <Link href="/packages" className="hover:text-primary">Packages</Link> &gt;{" "}
            <span className="text-navy">{pkg.destinationName}</span>
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {pkg.isBestseller && (
              <span className="rounded-full bg-peach px-3 py-1 text-[11px] font-bold text-primary">
                Bestseller
              </span>
            )}
            {pkg.freeCancellation && (
              <span className="rounded-full bg-green-50 px-3 py-1 text-[11px] font-bold text-green-700">
                Free Cancellation
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">{pkg.title}</h1>
              <p className="mt-1 text-sm text-muted">
                {pkg.nights}N/{pkg.days}D • {pkg.routeSummary} • {pkg.packageType === "customizable" ? "Customizable" : "Group Tour"}
              </p>
            </div>
            <button onClick={handleShare} className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-4 py-2 text-xs font-semibold hover:text-primary">
              <FontAwesomeIcon icon={faShareNodes} className="h-3.5 w-3.5" aria-hidden="true" /> Share
            </button>
          </div>

          {/* Photo Grid (exact Figma Package Details hero + lightbox) */}
          <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-12">
            <button
              type="button"
              onClick={() => setLightboxImg(gallery[0] || "/images/figma/raw_20.png")}
              className="group overflow-hidden rounded-2xl md:col-span-7"
            >
              <img src={gallery[0] || "/images/figma/raw_20.png"} alt={pkg?.title ?? "Package"} className="h-[320px] w-full object-cover transition duration-300 group-hover:scale-105 md:h-[380px]" />
            </button>
            <div className="grid grid-cols-2 gap-3 md:col-span-5">
              {gallery.slice(1, 5).concat(gallery[0] || "/images/figma/raw_20.png").slice(0, 4).map((img: string, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxImg(img)}
                  className="group overflow-hidden rounded-2xl"
                >
                  <img src={img || "/images/figma/raw_20.png"} alt={`${pkg?.title ?? "Package"} ${idx + 2}`} className="h-[154px] w-full object-cover transition duration-300 group-hover:scale-105 md:h-[184px]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Body + Sticky Sidebar */}
      <div className="container-vt mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {/* Summary Chips */}
          <div className="card-vt grid grid-cols-2 gap-3 p-4 sm:grid-cols-5">
            {[
              { icon: faCalendarDays, label: `${pkg.days} Days Plan` },
              { icon: faBuilding, label: `${pkg.counts?.hotels || 2} Hotels` },
              { icon: faCar, label: `${pkg.counts?.transfers || 2} Transfers` },
              { icon: faUtensils, label: `${pkg.counts?.meals || 5} Meals` },
              { icon: faCompass, label: `${pkg.counts?.activities || 2} Activities` },
            ].map((chip) => (
              <div key={chip.label} className="flex items-center justify-center gap-2 rounded-xl bg-[#f8f9fc] py-2.5 text-xs font-bold text-navy">
                <FontAwesomeIcon icon={chip.icon} className="h-4 w-4 text-primary" aria-hidden="true" />
                {chip.label}
              </div>
            ))}
          </div>

          {/* 4 Tabs */}
          <div className="mt-6 flex gap-2 overflow-x-auto border-b border-[#e3e6ee] pb-px">
            {[
              { id: "itinerary", label: "Itinerary" },
              { id: "overview", label: "Trip Overview" },
              { id: "reviews", label: `Reviews (${reviewList.length})` },
              { id: "terms", label: "Terms & Conditions" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`shrink-0 border-b-2 px-5 py-3 text-sm font-bold transition ${
                  activeTab === t.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:text-navy"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="mt-6">
            {activeTab === "itinerary" && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                {/* Left Vertical Route Timeline (exact Figma Package Details) */}
                <div className="md:col-span-3">
                  <div className="card-vt sticky top-24 p-4">
                    <p className="inline-flex rounded-full border border-navy/15 px-3 py-1 text-[11px] font-bold text-navy">
                      {pkg?.days ?? 0} Days Plan
                    </p>
                    <div className="mt-4 space-y-4 border-l-2 border-dashed border-primary/40 pl-4">
                      {(pkg?.itineraryDays ?? []).map((day: any) => {
                        const isCurrent = activeDay === day.dayNumber;
                        return (
                          <button
                            key={day.dayNumber}
                            type="button"
                            onClick={() => {
                              setActiveDay(day.dayNumber);
                              document.getElementById(`day-card-${day.dayNumber}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
                            }}
                            className="relative block w-full text-left"
                          >
                            <span
                              className={`absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white transition ${
                                isCurrent ? "bg-primary scale-125" : "bg-navy/40"
                              }`}
                            />
                            <p className={`text-xs font-bold ${isCurrent ? "text-primary" : "text-navy"}`}>
                              Day {day.dayNumber} • {day.city}
                            </p>
                            <p className="line-clamp-1 text-[10px] text-muted">{day.title}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Day Cards */}
                <div className="space-y-5 md:col-span-9">
                  {(pkg?.itineraryDays ?? []).map((day: any) => (
                    <div
                      id={`day-card-${day.dayNumber}`}
                      key={day.dayNumber}
                      className={`card-vt scroll-mt-28 overflow-hidden transition duration-200 ${activeDay === day.dayNumber ? "ring-2 ring-primary/30" : ""}`}
                    >
                      <div className="flex items-center justify-between bg-lavender/70 px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-white">
                            Day {day.dayNumber}
                          </span>
                          <div>
                            <h3 className="text-sm font-bold text-navy">{day.title}</h3>
                            <p className="inline-flex items-center gap-1 text-[11px] text-muted">
                              <FontAwesomeIcon icon={faLocationDot} className="h-3 w-3 text-primary" aria-hidden="true" /> {day.city}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-4 p-5">
                        {day.summary && <p className="text-xs text-gray-600">{day.summary}</p>}
                        {(day.items ?? []).map((item: any, idx: number) => (
                          <div key={idx} className="flex gap-3.5 rounded-xl border border-[#f0f2f7] p-3.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-peach text-primary">
                              {item.type === "hotel" && <FontAwesomeIcon icon={faBuilding} className="h-4 w-4" aria-hidden="true" />}
                              {item.type === "transfer" && <FontAwesomeIcon icon={faCar} className="h-4 w-4" aria-hidden="true" />}
                              {item.type === "meal" && <FontAwesomeIcon icon={faUtensils} className="h-4 w-4" aria-hidden="true" />}
                              {(item.type === "activity" || item.type === "note") && <FontAwesomeIcon icon={faCompass} className="h-4 w-4" aria-hidden="true" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-bold text-navy">{item.title}</p>
                                {item.duration && (
                                  <span className="rounded bg-[#f3f4f8] px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                                    {item.duration}
                                  </span>
                                )}
                              </div>
                              {item.subtitle && <p className="text-xs font-medium text-primary">{item.subtitle}</p>}
                              {item.description && <p className="mt-1 text-xs text-gray-600">{item.description}</p>}
                              {item.image && (
                                <img src={item.image} alt={item.title} className="mt-2.5 h-32 w-full max-w-[220px] rounded-xl object-cover" />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "overview" && (
              <div className="card-vt space-y-4 p-6">
                <h3 className="text-lg font-bold text-navy">About This Holiday</h3>
                <p className="text-sm leading-relaxed text-gray-600">{pkg.summary}</p>
                <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                  {(pkg.highlights || []).map((h: string) => (
                    <div key={h} className="flex items-center gap-2 rounded-xl bg-peach/50 px-4 py-3 text-sm font-medium text-navy">
                      <FontAwesomeIcon icon={faCheck} className="h-4 w-4 text-primary" aria-hidden="true" /> {h}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-5">
                {/* Interactive Review Form */}
                <form onSubmit={handleReviewSubmit} className="card-vt space-y-3 p-5">
                  <h3 className="text-sm font-bold text-navy">Write a Review</h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      placeholder="Your name"
                      className="rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs outline-none focus:border-primary"
                    />
                    <div className="flex items-center gap-1.5 rounded-xl border border-[#e3e6ee] px-3.5 py-2">
                      <span className="mr-1 text-xs text-muted">Rating:</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRevRating(n)}
                          aria-label={`Rate ${n} stars`}
                        >
                          <FontAwesomeIcon
                            icon={faStar}
                            className={`h-4 w-4 ${n <= revRating ? "text-[#f5b400]" : "text-gray-200"}`}
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder="Headline (optional)"
                    className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs outline-none focus:border-primary"
                  />
                  <textarea
                    required
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share your experience..."
                    className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs outline-none focus:border-primary"
                  />
                  <button type="submit" disabled={revSubmitting} className="btn-primary px-5 py-2 text-xs">
                    {revSubmitting ? "Posting..." : "Post Review"}
                  </button>
                </form>

                {reviewList.length === 0 ? (
                  <div className="card-vt p-6 text-center text-sm text-muted">No reviews yet. Be the first!</div>
                ) : (
                  reviewList.map((r: any, idx: number) => (
                    <div key={r?._id || idx} className="card-vt p-5">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-navy">{r?.authorName ?? "Traveler"}</p>
                        <span className="inline-flex items-center gap-1 rounded bg-navy px-2 py-0.5 text-xs font-bold text-white">
                          <FontAwesomeIcon icon={faStar} className="h-3 w-3 text-[#f5b400]" aria-hidden="true" /> {r?.rating ?? 5}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-navy">{r?.title ?? "Great trip"}</p>
                      <p className="mt-1 text-xs text-gray-600">{r?.comment ?? ""}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === "terms" && (
              <div className="card-vt p-6">
                <h3 className="text-lg font-bold text-navy">Terms &amp; Cancellation Policy</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-gray-600">
                  {(pkg.termsAndConditions || []).map((t: string) => (
                    <li key={t} className="flex items-start gap-2">
                      <FontAwesomeIcon icon={faCheck} className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Right Booking Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5">
            <div className="card-vt p-6">
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-muted line-through">
                  <Price amount={pkg.originalPricePerPerson} />
                </span>
                {pkg.discountPercent > 0 && (
                  <span className="rounded bg-green-50 px-2 py-0.5 text-[10px] font-bold text-green-700">
                    {pkg.discountPercent}% OFF
                  </span>
                )}
              </div>
              <p className="mt-1 text-3xl font-extrabold text-navy">
                <Price amount={pkg.basePricePerPerson} />
                <span className="text-sm font-medium text-muted"> / Adult</span>
              </p>
              <p className="mt-0.5 text-[11px] text-muted">Excluding applicable taxes ({pkg.taxPercent}%)</p>

              <button
                onClick={handleBook}
                disabled={bookingLoading}
                className="btn-primary mt-5 w-full py-3"
              >
                {bookingLoading ? "Confirming..." : "Book Trip"}
              </button>
              <button
                onClick={() => openEnquiry(pkg.title)}
                className="btn-outline mt-2.5 w-full py-2.5"
              >
                Talk to Expert
              </button>
            </div>

            <div className="card-vt p-6">
              <h4 className="text-sm font-bold text-navy">Includes</h4>
              <ul className="mt-3 space-y-2 text-xs text-gray-600">
                {(pkg.includes || []).map((inc: string) => (
                  <li key={inc} className="flex items-start gap-2">
                    <FontAwesomeIcon icon={faCheck} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-600" aria-hidden="true" />
                    {inc}
                  </li>
                ))}
              </ul>

              <h4 className="mt-5 text-sm font-bold text-navy">Excludes</h4>
              <ul className="mt-3 space-y-2 text-xs text-gray-600">
                {(pkg.excludes || []).map((exc: string) => (
                  <li key={exc} className="flex items-start gap-2">
                    <FontAwesomeIcon icon={faXmark} className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" aria-hidden="true" />
                    {exc}
                  </li>
                ))}
              </ul>

              <Link
                href={`/plan-trip?destination=${encodeURIComponent(pkg?.destinationName ?? "")}&nights=${pkg?.nights ?? 4}`}
                className="btn-primary mt-6 w-full"
              >
                Customize Trip
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Gallery Lightbox Modal */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            aria-label="Close lightbox"
            className="absolute right-5 top-5 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
          >
            <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
          </button>
          <img
            src={lightboxImg}
            alt="Package preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
