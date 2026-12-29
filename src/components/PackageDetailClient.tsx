"use client";

import { useEffect, useMemo, useState } from "react";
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
  faCircleCheck,
} from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { Price } from "@/components/Price";
import { useApp } from "@/components/AppProvider";
import { useWhatsAppNumber } from "@/lib/useWhatsAppNumber";
import { formatPrice } from "@/lib/utils";
import { buildWhatsAppUrl, formatPackageWhatsAppMessage } from "@/lib/whatsapp";

export function PackageDetailClient({
  pkg,
  reviews,
}: {
  pkg: any;
  reviews: any[];
}) {
  const router = useRouter();
  const { user, currency, showToast, openEnquiry } = useApp();
  const waNumber = useWhatsAppNumber();
  const [activeTab, setActiveTab] = useState<"itinerary" | "overview" | "reviews" | "terms">("itinerary");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bkName, setBkName] = useState(user?.name || "");
  const [bkEmail, setBkEmail] = useState(user?.email || "");
  const [bkPhone, setBkPhone] = useState("");
  const [bkStartDate, setBkStartDate] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [bkAdults, setBkAdults] = useState(2);
  const [bkChildren, setBkChildren] = useState(0);
  const [bkMessage, setBkMessage] = useState("");
  const [bkError, setBkError] = useState("");
  const [bkEmailSent, setBkEmailSent] = useState(false);
  const [bkConfirmedRef, setBkConfirmedRef] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const [activeDay, setActiveDay] = useState<number>(pkg?.itineraryDays?.[0]?.dayNumber ?? 1);
  const [reviewList, setReviewList] = useState<any[]>(Array.isArray(reviews) ? reviews : []);
  const [revName, setRevName] = useState(user?.name ?? "");
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revPendingNotice, setRevPendingNotice] = useState(false);
  const [revSort, setRevSort] = useState<"newest" | "highest" | "lowest">("newest");

  useEffect(() => {
    if (user?.name && !revName) setRevName(user.name);
    if (user?.name && !bkName) setBkName(user.name);
    if (user?.email && !bkEmail) setBkEmail(user.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.name, user?.email]);

  // Always sync live approved reviews so admin approve/reject changes reflect immediately
  useEffect(() => {
    if (!pkg?.slug) return;
    let active = true;
    fetch(`/api/packages/${pkg.slug}/reviews`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !Array.isArray(d?.reviews)) return;
        setReviewList((prev) => {
          const localPending = prev.filter((item: any) => item?.status === "pending");
          const serverIds = new Set(d.reviews.map((x: any) => String(x?._id)));
          const keptPending = localPending.filter((item: any) => !serverIds.has(String(item?._id)));
          return [...keptPending, ...d.reviews];
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pkg?.slug, activeTab]);

  const approvedReviews = useMemo(
    () => reviewList.filter((r: any) => r?.status !== "pending" && r?.status !== "rejected"),
    [reviewList]
  );

  const ratingStats = useMemo(() => {
    const total = approvedReviews.length;
    const sum = approvedReviews.reduce((s, r: any) => s + (Number(r?.rating) || 5), 0);
    const avg = total > 0 ? Math.round((sum / total) * 10) / 10 : Number(pkg?.ratingAvg) || 0;
    const counts = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: approvedReviews.filter((r: any) => Math.round(Number(r?.rating) || 5) === star).length,
    }));
    return { total, avg, counts };
  }, [approvedReviews, pkg?.ratingAvg]);

  const sortedReviews = useMemo(() => {
    const list = [...reviewList];
    if (revSort === "highest") {
      return list.sort((a, b) => (Number(b?.rating) || 0) - (Number(a?.rating) || 0));
    }
    if (revSort === "lowest") {
      return list.sort((a, b) => (Number(a?.rating) || 0) - (Number(b?.rating) || 0));
    }
    return list.sort((a, b) => {
      const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [reviewList, revSort]);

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
        setReviewList((prev) => [{ ...data.review, status: "pending" }, ...prev]);
        setRevTitle("");
        setRevComment("");
        setRevRating(5);
        setRevPendingNotice(true);
        showToast(data?.message || "Submitted! Your review is awaiting admin approval.");
      } else {
        showToast(data?.error || "Could not submit review", "error");
      }
    } catch {
      showToast("Network error submitting review", "error");
    } finally {
      setRevSubmitting(false);
    }
  };

  const openBookingModal = () => {
    setBkError("");
    setBkConfirmedRef(null);
    setBkEmailSent(false);
    setBkMessage("");
    if (user?.name) setBkName(user.name);
    if (user?.email) setBkEmail(user.email);
    setBookingModalOpen(true);
  };

  const handleBook = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanName = bkName.trim();
    const cleanEmail = bkEmail.trim();
    const cleanPhone = bkPhone.trim();
    if (!cleanName || !cleanEmail || !cleanPhone) {
      setBkError("Please enter your full name, email address, and phone number.");
      return;
    }
    setBkError("");
    setBookingLoading(true);
    try {
      const nights = Math.max(1, Number(pkg?.nights) || 4);
      const startObj = new Date(bkStartDate || Date.now() + 7 * 86400000);
      const endDate = new Date(startObj.getTime() + nights * 86400000)
        .toISOString()
        .slice(0, 10);
      const perPerson = Number(pkg?.basePricePerPerson) || 0;
      const taxPct = Number(pkg?.taxPercent) || 0;
      const subtotal = Math.round(perPerson * (bkAdults + bkChildren * 0.75));
      const total = Math.round(subtotal * (1 + taxPct / 100));

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageSlug: pkg.slug,
          title: pkg.title,
          subtitle: pkg.routeSummary,
          routeSummary: pkg.routeSummary,
          coverImage: pkg.coverImage,
          nights,
          days: Number(pkg?.days) || nights + 1,
          startDate: bkStartDate,
          endDate,
          pax: { adults: bkAdults, children: bkChildren, infants: 0, seniorCitizens: 0 },
          totalPriceBase: total,
          customerName: cleanName,
          customerEmail: cleanEmail,
          customerPhone: cleanPhone,
          message: bkMessage.trim(),
          itineraryDays: pkg.itineraryDays,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.booking) {
        const ref = String(data.booking.referenceCode || "BK");
        const sent = Boolean(data?.emailSent?.customer);
        setBkEmailSent(sent);
        setBkConfirmedRef(ref);
        showToast(
          sent
            ? `Booking created (${ref})! Confirmation emailed to ${cleanEmail}.`
            : `Booking created! Ref: ${ref}`
        );
      } else {
        setBkError(String(data?.error || "Could not create booking. Please check your details."));
      }
    } catch {
      setBkError("Network error while creating booking. Please try again.");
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
                {/* Rating Summary & Breakdown */}
                <div className="card-vt grid grid-cols-1 gap-5 p-5 sm:grid-cols-12">
                  <div className="flex flex-col items-center justify-center rounded-2xl bg-peach/60 px-4 py-5 text-center sm:col-span-4">
                    <p className="text-4xl font-extrabold text-navy">
                      {ratingStats.total > 0 ? ratingStats.avg.toFixed(1) : "—"}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <FontAwesomeIcon
                          key={n}
                          icon={faStar}
                          className={`h-3.5 w-3.5 ${
                            n <= Math.round(ratingStats.avg) ? "text-[#f5b400]" : "text-gray-300"
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-muted">
                      {ratingStats.total} approved review{ratingStats.total === 1 ? "" : "s"}
                    </p>
                  </div>

                  <div className="flex flex-col justify-center space-y-2 sm:col-span-8">
                    {ratingStats.counts.map((row) => {
                      const pct = ratingStats.total > 0 ? Math.round((row.count / ratingStats.total) * 100) : 0;
                      return (
                        <div key={row.star} className="flex items-center gap-2.5 text-xs">
                          <span className="w-8 shrink-0 font-bold text-navy">{row.star} ★</span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#eef0f6]">
                            <div
                              className="h-full rounded-full bg-[#f5b400] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-10 shrink-0 text-right font-semibold text-muted">
                            {row.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Interactive Review Form */}
                <form onSubmit={handleReviewSubmit} className="card-vt space-y-3 p-5">
                  <h3 className="text-sm font-bold text-navy">Write a Review</h3>
                  {revPendingNotice && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                      Thank you! Your review is submitted and awaiting admin approval before appearing publicly.
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      placeholder="Your name"
                      className="min-h-[40px] rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs outline-none focus:border-primary"
                    />
                    <div className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#e3e6ee] px-3.5 py-2">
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
                            className={`h-4 w-4 transition ${n <= revRating ? "text-[#f5b400]" : "text-gray-200 hover:text-amber-300"}`}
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
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs outline-none focus:border-primary"
                  />
                  <textarea
                    required
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share your experience..."
                    className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs outline-none focus:border-primary"
                  />
                  <button type="submit" disabled={revSubmitting} className="btn-primary min-h-[40px] px-5 py-2 text-xs">
                    {revSubmitting ? "Submitting..." : "Submit Review"}
                  </button>
                </form>

                {/* Sort Controls */}
                {sortedReviews.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-navy">
                      Traveler Reviews ({sortedReviews.length})
                    </p>
                    <select
                      aria-label="Sort reviews"
                      value={revSort}
                      onChange={(e) => setRevSort(e.target.value as typeof revSort)}
                      className="min-h-[34px] rounded-full border border-[#e3e6ee] bg-white px-3.5 text-xs font-semibold text-navy outline-none focus:border-primary"
                    >
                      <option value="newest">Newest First</option>
                      <option value="highest">Highest Rated</option>
                      <option value="lowest">Lowest Rated</option>
                    </select>
                  </div>
                )}

                {sortedReviews.length === 0 ? (
                  <div className="card-vt p-6 text-center text-sm text-muted">No reviews yet. Be the first!</div>
                ) : (
                  sortedReviews.map((r: any, idx: number) => {
                    const author = String(r?.authorName ?? "Traveler").trim() || "Traveler";
                    const initials = author
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase() || "")
                      .join("");
                    const dateLabel = r?.createdAt
                      ? new Date(r.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })
                      : "";
                    const isPending = r?.status === "pending";

                    return (
                      <div key={r?._id || idx} className="card-vt p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-peach text-xs font-extrabold text-primary">
                              {initials || "T"}
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-navy">{author}</p>
                                {isPending ? (
                                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                    Pending Approval
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                    Approved
                                  </span>
                                )}
                              </div>
                              {dateLabel && (
                                <p className="text-[11px] text-muted">{dateLabel}</p>
                              )}
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2.5 py-1 text-xs font-bold text-white">
                            <FontAwesomeIcon icon={faStar} className="h-3 w-3 text-[#f5b400]" aria-hidden="true" />{" "}
                            {Number(r?.rating) || 5}
                          </span>
                        </div>
                        <p className="mt-3 text-sm font-semibold text-navy">{r?.title ?? "Great trip"}</p>
                        <p className="mt-1 text-xs leading-relaxed text-gray-600">{r?.comment ?? ""}</p>
                      </div>
                    );
                  })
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
                type="button"
                onClick={openBookingModal}
                disabled={bookingLoading}
                className="btn-primary mt-5 min-h-[44px] w-full py-3"
              >
                Book Trip
              </button>
              <button
                type="button"
                onClick={() => openEnquiry(pkg.title)}
                className="btn-outline mt-2.5 min-h-[42px] w-full py-2.5"
              >
                Talk to Expert
              </button>
              {(() => {
                const waHref = buildWhatsAppUrl(
                  waNumber,
                  formatPackageWhatsAppMessage({
                    title: pkg?.title,
                    nights: Number(pkg?.nights) || undefined,
                    days: Number(pkg?.days) || undefined,
                    priceText: formatPrice(Number(pkg?.basePricePerPerson) || 0, currency),
                    url: typeof window !== "undefined" ? window.location.href : "",
                  })
                );
                if (!waHref) return null;
                return (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Ask about this package on WhatsApp"
                    className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                  >
                    <FontAwesomeIcon icon={faWhatsapp} className="h-4 w-4" aria-hidden="true" />
                    Ask on WhatsApp
                  </a>
                );
              })()}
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

      {/* Booking Details Modal — asks for customer details instead of silent fake booking */}
      {bookingModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Complete your booking"
          onClick={() => !bookingLoading && setBookingModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#f0f2f7] pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Book Package
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold text-navy">{pkg.title}</h2>
                <p className="text-xs text-muted">
                  {pkg.nights}N/{pkg.days}D · {pkg.destinationName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingModalOpen(false)}
                aria-label="Close booking modal"
                className="rounded-full p-1.5 text-muted hover:bg-[#f6f7fb] hover:text-navy"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {bkConfirmedRef ? (
              <div className="py-6 text-center">
                <FontAwesomeIcon
                  icon={faCircleCheck}
                  className="mx-auto h-12 w-12 text-emerald-600"
                  aria-hidden="true"
                />
                <h3 className="mt-3 text-xl font-extrabold text-navy">Booking Confirmed!</h3>
                <p className="mt-1.5 text-xs text-muted">
                  Reference:{" "}
                  <strong className="font-mono text-primary">{bkConfirmedRef}</strong>
                </p>
                <p className="mt-1 text-xs text-gray-600">
                  Booked for <strong>{bkName}</strong> ({bkEmail}).{" "}
                  {bkEmailSent
                    ? "A confirmation email has been sent to your inbox."
                    : "Our team will reach out shortly."}
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setBookingModalOpen(false)}
                    className="btn-outline min-h-[40px] flex-1 text-xs"
                  >
                    Close
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        setBookingModalOpen(false);
                        router.push("/account/bookings");
                      }}
                      className="btn-primary min-h-[40px] flex-1 text-xs"
                    >
                      View My Bookings
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleBook} className="mt-4 space-y-3.5 text-xs">
                {bkError && (
                  <div className="rounded-xl bg-red-50 px-3.5 py-2.5 font-medium text-red-700">
                    {bkError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-name" className="mb-1 block font-bold text-navy">
                      Full Name *
                    </label>
                    <input
                      id="bk-name"
                      required
                      value={bkName}
                      onChange={(e) => setBkName(e.target.value)}
                      placeholder="Enter your full name"
                      className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label htmlFor="bk-email" className="mb-1 block font-bold text-navy">
                      Email Address *
                    </label>
                    <input
                      id="bk-email"
                      type="email"
                      required
                      value={bkEmail}
                      onChange={(e) => setBkEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-phone" className="mb-1 block font-bold text-navy">
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="bk-phone"
                      required
                      value={bkPhone}
                      onChange={(e) => setBkPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label htmlFor="bk-date" className="mb-1 block font-bold text-navy">
                      Departure Date *
                    </label>
                    <input
                      id="bk-date"
                      type="date"
                      required
                      min={new Date().toISOString().slice(0, 10)}
                      value={bkStartDate}
                      onChange={(e) => setBkStartDate(e.target.value)}
                      className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="bk-adults" className="mb-1 block font-bold text-navy">
                      Adults
                    </label>
                    <input
                      id="bk-adults"
                      type="number"
                      min={1}
                      max={50}
                      value={bkAdults}
                      onChange={(e) => setBkAdults(Math.max(1, Number(e.target.value) || 1))}
                      className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label htmlFor="bk-children" className="mb-1 block font-bold text-navy">
                      Children (75% rate)
                    </label>
                    <input
                      id="bk-children"
                      type="number"
                      min={0}
                      max={50}
                      value={bkChildren}
                      onChange={(e) => setBkChildren(Math.max(0, Number(e.target.value) || 0))}
                      className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="bk-message" className="mb-1 block font-bold text-navy">
                    Message / Special Requests <span className="font-normal text-muted">(Optional)</span>
                  </label>
                  <textarea
                    id="bk-message"
                    rows={3}
                    maxLength={2000}
                    value={bkMessage}
                    onChange={(e) => setBkMessage(e.target.value)}
                    placeholder="Hotel preferences, flight requests, celebration notes, meal preferences..."
                    className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
                  />
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-peach/65 px-4 py-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-muted">Estimated Total (incl. tax)</p>
                    <p className="text-[11px] text-gray-600">
                      {bkAdults} Adult{bkAdults === 1 ? "" : "s"}
                      {bkChildren > 0 ? `, ${bkChildren} Child${bkChildren === 1 ? "" : "ren"}` : ""}
                    </p>
                  </div>
                  <p className="text-lg font-extrabold text-primary">
                    {formatPrice(
                      Math.round(
                        Math.round((Number(pkg?.basePricePerPerson) || 0) * (bkAdults + bkChildren * 0.75)) *
                          (1 + (Number(pkg?.taxPercent) || 0) / 100)
                      ),
                      currency
                    )}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="btn-primary min-h-[44px] w-full text-sm disabled:opacity-60"
                >
                  {bookingLoading ? "Confirming Booking..." : "Confirm Booking"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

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
