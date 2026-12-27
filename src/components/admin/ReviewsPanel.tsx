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

  const filteredReviews = useMemo(
    () => reviews.filter((r) => statusFilter === "all" || r?.status === statusFilter),
    [reviews, statusFilter]
  );

  const moderateReview = async (id: string, status: "approved" | "rejected") => {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "review", id, status }),
    });
    if (res.ok) {
      showToast(`Review ${status}!`);
      loadData();
    } else {
      showToast("Moderation failed", "error");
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
          <div className="flex flex-wrap gap-2">
            {["all", "approved", "pending", "rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize ${
                  statusFilter === st ? "bg-navy text-white" : "bg-white text-navy hover:bg-peach"
                }`}
              >
                {st}
              </button>
            ))}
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
                      <span className="rounded-full bg-[#f3f5fa] px-2 py-0.5 text-[10px] font-semibold text-muted">
                        {r.packageSlug}
                      </span>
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
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => moderateReview(r._id, "approved")}
                      aria-label="Approve review"
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-[11px] font-bold text-green-700 hover:bg-green-600 hover:text-white"
                    >
                      <FontAwesomeIcon icon={faCheck} className="h-3 w-3" aria-hidden="true" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateReview(r._id, "rejected")}
                      aria-label="Reject review"
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700 hover:bg-amber-600 hover:text-white"
                    >
                      <FontAwesomeIcon icon={faXmark} className="h-3 w-3" aria-hidden="true" />
                      Reject
                    </button>
                    <button
                      type="button"
                      aria-label="Delete review"
                      onClick={() =>
                        onRequestDelete(`review by "${r.authorName}"`, async () => {
                          const res = await fetch(`/api/admin/reviews?kind=review&id=${r._id}`, { method: "DELETE" });
                          if (res.ok) { showToast("Review deleted"); loadData(); }
                          else showToast("Admin role required", "error");
                        })
                      }
                      className="inline-flex min-h-[32px] items-center rounded-full bg-red-50 px-2.5 py-1 text-red-600 hover:bg-red-600 hover:text-white"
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
