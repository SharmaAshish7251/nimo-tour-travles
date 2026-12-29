"use client";

import { useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faStar,
  faCheck,
  faXmark,
  faTrash,
  faPenToSquare,
  faRotate,
  faQuoteLeft,
  faClock,
} from "@fortawesome/free-solid-svg-icons";
import { ImageUploadField } from "./ImageUploadField";
import { TravelLoader } from "@/components/TravelLoader";

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
  onRequestDelete: (label: string, onConfirm: () => Promise<void>) => void;
}

const EMPTY_TESTIMONIAL = {
  _id: "",
  authorName: "",
  authorRole: "Traveler",
  avatar: "/images/figma/raw_1.jpeg",
  rating: 5,
  quote: "",
  isFeatured: true,
};

export function ReviewsPanel({ showToast, onRequestDelete }: Props) {
  const [tab, setTabState] = useState<"reviews" | "testimonials">("reviews");

  const setTab = (next: "reviews" | "testimonials") => {
    setTabState(next);
    try {
      window.localStorage.setItem("nimo_reviews_tab", next);
      const url = new URL(window.location.href);
      url.searchParams.set("reviews", next);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("reviews");
      const saved = fromUrl || window.localStorage.getItem("nimo_reviews_tab");
      if (saved === "reviews" || saved === "testimonials") setTabState(saved);
    } catch {}
  }, []);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_TESTIMONIAL });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setReviews(Array.isArray(d?.reviews) ? d.reviews : []);
        setTestimonials(Array.isArray(d?.testimonials) ? d.testimonials : []);
      }
    } catch {
      showToast("Failed to load reviews & testimonials", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { all: reviews.length, approved: 0, pending: 0, rejected: 0 };
    for (const r of reviews) {
      const s = String(r?.status ?? "pending");
      if (s === "approved") counts.approved += 1;
      else if (s === "rejected") counts.rejected += 1;
      else counts.pending += 1;
    }
    return counts;
  }, [reviews]);

  const pendingCount = statusCounts.pending;

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((r) => {
      if (statusFilter !== "all" && r?.status !== statusFilter) return false;
      if (!q) return true;
      return `${r?.authorName ?? ""} ${r?.packageSlug ?? ""} ${r?.title ?? ""} ${r?.comment ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [reviews, statusFilter, searchQuery]);

  const moderateReview = async (id: string, status: "approved" | "rejected" | "pending") => {
    if (!id || busyId) return;
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "review", id, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(String(data?.error || "Moderation failed"), "error");
        return;
      }
      // Update row immediately without flashing the whole loader
      setReviews((prev) =>
        prev.map((r) => (r._id === id ? { ...r, status: data?.item?.status ?? status } : r))
      );
      const avg = Number(data?.packageRating?.avg) || 0;
      const count = Number(data?.packageRating?.count) || 0;
      const ratingNote =
        count > 0
          ? ` Package rating: ${avg.toFixed(1)}/5 (${count} approved).`
          : " Package now has 0 approved reviews.";
      showToast(`Review marked ${status}!${ratingNote}`);
    } catch {
      showToast("Network error while moderating review", "error");
    } finally {
      setBusyId(null);
    }
  };

  const approveAllPending = async () => {
    const pendings = reviews.filter((r) => r?.status === "pending");
    if (pendings.length === 0 || busyId) return;
    setBusyId("__bulk__");
    let okCount = 0;
    try {
      for (const r of pendings) {
        const res = await fetch("/api/admin/reviews", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "review", id: r._id, status: "approved" }),
        });
        if (res.ok) okCount += 1;
      }
      showToast(`Approved ${okCount} pending review${okCount === 1 ? "" : "s"}!`);
      await loadData();
    } catch {
      showToast("Could not approve all pending reviews", "error");
    } finally {
      setBusyId(null);
    }
  };

  const saveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(form._id);
    const res = await fetch("/api/admin/reviews", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "testimonial",
        ...(isEdit ? { id: form._id } : {}),
        authorName: form.authorName,
        authorRole: form.authorRole,
        avatar: form.avatar,
        rating: Math.round(Number(form.rating) || 5),
        quote: form.quote,
        isFeatured: form.isFeatured,
      }),
    });
    if (res.ok) {
      showToast(isEdit ? "Testimonial updated!" : "Testimonial added!");
      setForm({ ...EMPTY_TESTIMONIAL });
      loadData();
    } else {
      showToast("Could not save testimonial", "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Reviews &amp; Testimonials</h1>
          <p className="text-xs text-muted">Moderate package reviews and manage featured homepage stories</p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-4 py-1.5 text-xs font-bold text-navy hover:bg-[#f8f9fc]"
        >
          <FontAwesomeIcon icon={faRotate} className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      <div className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-[#e3e6ee]">
        <button
          type="button"
          onClick={() => setTab("reviews")}
          className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-bold transition ${
            tab === "reviews" ? "bg-primary text-white shadow-pill" : "text-gray-600 hover:text-navy"
          }`}
        >
          Package Reviews ({reviews.length})
          {pendingCount > 0 && (
            <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {pendingCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab("testimonials")}
          className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-bold transition ${
            tab === "testimonials" ? "bg-primary text-white shadow-pill" : "text-gray-600 hover:text-navy"
          }`}
        >
          Testimonials ({testimonials.length})
        </button>
      </div>

      {tab === "reviews" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {(["all", "approved", "pending", "rejected"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[34px] rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                    statusFilter === st ? "bg-navy text-white" : "bg-white text-navy hover:bg-peach"
                  }`}
                >
                  {st} ({statusCounts[st]})
                </button>
              ))}
              {pendingCount > 0 && (
                <button
                  type="button"
                  disabled={busyId === "__bulk__"}
                  onClick={() => void approveAllPending()}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <FontAwesomeIcon icon={faCheck} className="h-3 w-3" aria-hidden="true" />
                  {busyId === "__bulk__" ? "Approving..." : `Approve All Pending (${pendingCount})`}
                </button>
              )}
            </div>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search author, package, comment..."
              className="min-h-[34px] w-full rounded-full border border-[#e3e6ee] bg-white px-4 text-xs outline-none focus:border-primary sm:w-64"
            />
          </div>

          <div className="card-vt divide-y divide-[#f0f2f7]">
            {loading ? (
              <TravelLoader compact label="Loading reviews..." />
            ) : filteredReviews.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted">No package reviews match this filter.</p>
            ) : (
              filteredReviews.map((r) => (
                <div key={r._id} className="flex flex-wrap items-start justify-between gap-4 p-4 text-xs">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-navy">{r.authorName}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500">
                        <FontAwesomeIcon icon={faStar} className="h-3 w-3" aria-hidden="true" />
                        {r.rating}/5
                      </span>
                      <a
                        href={`/packages/${r.packageSlug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-[#f3f5fa] px-2.5 py-0.5 text-[10px] font-semibold text-primary hover:underline"
                      >
                        {r.packageSlug} ↗
                      </a>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                          r.status === "approved"
                            ? "bg-green-50 text-green-700"
                            : r.status === "rejected"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    {r.title && <p className="font-semibold text-navy">{r.title}</p>}
                    <p className="text-gray-600">{r.comment}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {r.status !== "approved" && (
                      <button
                        type="button"
                        disabled={busyId === r._id || busyId === "__bulk__"}
                        onClick={() => void moderateReview(r._id, "approved")}
                        aria-label="Approve review"
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <FontAwesomeIcon icon={faCheck} className="h-3 w-3" aria-hidden="true" />
                        {busyId === r._id ? "Saving..." : "Approve"}
                      </button>
                    )}
                    {r.status !== "rejected" && (
                      <button
                        type="button"
                        disabled={busyId === r._id || busyId === "__bulk__"}
                        onClick={() => void moderateReview(r._id, "rejected")}
                        aria-label="Reject review"
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1 text-[11px] font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                      >
                        <FontAwesomeIcon icon={faXmark} className="h-3 w-3" aria-hidden="true" />
                        {busyId === r._id ? "Saving..." : "Reject"}
                      </button>
                    )}
                    {r.status !== "pending" && (
                      <button
                        type="button"
                        disabled={busyId === r._id || busyId === "__bulk__"}
                        onClick={() => void moderateReview(r._id, "pending")}
                        title="Move back to Pending"
                        aria-label="Move review back to pending"
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#e3e6ee] bg-white px-3 py-1 text-[11px] font-semibold text-muted transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 disabled:opacity-50"
                      >
                        <FontAwesomeIcon icon={faClock} className="h-2.5 w-2.5" aria-hidden="true" />
                        Pending
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === r._id}
                      aria-label="Delete review"
                      onClick={() =>
                        onRequestDelete(`review by "${r.authorName}"`, async () => {
                          const res = await fetch(`/api/admin/reviews?kind=review&id=${r._id}`, { method: "DELETE" });
                          if (res.ok) {
                            setReviews((prev) => prev.filter((item) => item._id !== r._id));
                            showToast("Review deleted");
                          } else {
                            const d = await res.json().catch(() => ({}));
                            showToast(String(d?.error || "Admin role required"), "error");
                          }
                        })
                      }
                      className="inline-flex min-h-[34px] items-center rounded-full bg-red-50 px-2.5 py-1 text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <form onSubmit={saveTestimonial} className="card-vt grid grid-cols-1 gap-3 p-5 text-xs sm:grid-cols-3">
            <p className="text-sm font-bold text-navy sm:col-span-3">
              {form._id ? `Edit Testimonial: ${form.authorName}` : "Add New Testimonial"}
            </p>
            <input
              required
              placeholder="Author Name"
              value={form.authorName}
              onChange={(e) => setForm({ ...form, authorName: e.target.value })}
              className="rounded-xl border px-3 py-2"
            />
            <input
              placeholder="Role (e.g. Solo Traveler)"
              value={form.authorRole}
              onChange={(e) => setForm({ ...form, authorRole: e.target.value })}
              className="rounded-xl border px-3 py-2"
            />
            <select
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: Number(e.target.value) || 5 })}
              className="rounded-xl border bg-white px-3 py-2"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Stars</option>
              ))}
            </select>
            <div className="sm:col-span-3">
              <ImageUploadField
                label="Author Avatar (400×400)"
                value={form.avatar}
                onChange={(url) => setForm({ ...form, avatar: url })}
                folder="destinations"
                placeholder="/images/figma/raw_1.jpeg"
                fallbackSrc="/images/figma/raw_1.jpeg"
                targetWidth={400}
                targetHeight={400}
                fitMode="cover"
                showToast={showToast}
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="Customer quote..."
              value={form.quote}
              onChange={(e) => setForm({ ...form, quote: e.target.value })}
              className="rounded-xl border px-3 py-2 sm:col-span-3"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-3">
              <label className="flex items-center gap-2 font-bold text-navy">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  className="h-4 w-4 accent-[#eb662b]"
                />
                Feature on Homepage
              </label>
              <div className="flex gap-2">
                {form._id && (
                  <button type="button" onClick={() => setForm({ ...EMPTY_TESTIMONIAL })} className="btn-outline min-h-[38px] px-4 text-xs">
                    Cancel
                  </button>
                )}
                <button type="submit" className="btn-primary min-h-[38px] px-5 text-xs">
                  {form._id ? "Update Testimonial" : "+ Add Testimonial"}
                </button>
              </div>
            </div>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {testimonials.map((t) => (
              <div key={t._id} className="card-vt flex flex-col gap-3 p-4 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={t.avatar || "/images/figma/raw_1.jpeg"} alt={t.authorName} className="h-11 w-11 rounded-full object-cover" />
                    <div>
                      <p className="font-bold text-navy">{t.authorName}</p>
                      <p className="text-[11px] text-muted">{t.authorRole} • {t.rating}/5★</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {t.isFeatured && (
                      <span className="rounded-full bg-peach px-2 py-0.5 text-[10px] font-bold text-primary">Featured</span>
                    )}
                    <button
                      type="button"
                      aria-label={`Edit ${t.authorName}`}
                      onClick={() =>
                        setForm({
                          _id: t._id,
                          authorName: t.authorName ?? "",
                          authorRole: t.authorRole ?? "Traveler",
                          avatar: t.avatar ?? "/images/figma/raw_1.jpeg",
                          rating: Number(t.rating) || 5,
                          quote: t.quote ?? "",
                          isFeatured: t.isFeatured !== false,
                        })
                      }
                      className="text-navy hover:text-primary"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${t.authorName}`}
                      onClick={() =>
                        onRequestDelete(`testimonial by "${t.authorName}"`, async () => {
                          const res = await fetch(`/api/admin/reviews?kind=testimonial&id=${t._id}`, { method: "DELETE" });
                          if (res.ok) { showToast("Testimonial deleted"); loadData(); }
                          else showToast("Admin role required", "error");
                        })
                      }
                      className="text-red-500 hover:text-red-700"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="text-gray-600">
                  <FontAwesomeIcon icon={faQuoteLeft} className="mr-1.5 h-3 w-3 text-primary/40" aria-hidden="true" />
                  {t.quote}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
