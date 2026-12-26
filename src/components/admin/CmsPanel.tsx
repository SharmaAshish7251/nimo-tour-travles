"use client";

import { useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPenToSquare, faTrash } from "@fortawesome/free-solid-svg-icons";
import { ImageUploadField } from "./ImageUploadField";

interface Props {
  blogs: any[];
  faqs: any[];
  showToast: (msg: string, type?: "success" | "error") => void;
  onRefresh: () => void;
  onRequestDelete: (label: string, onConfirm: () => Promise<void>) => void;
}

const EMPTY_BLOG = {
  _id: "",
  title: "",
  category: "Travel Tips",
  excerpt: "",
  content: "",
  coverImage: "",
  status: "published" as "published" | "draft",
};

const EMPTY_FAQ = {
  _id: "",
  question: "",
  answer: "",
  category: "General",
  isActive: true,
};

export function CmsPanel({ blogs, faqs, showToast, onRefresh, onRequestDelete }: Props) {
  const [blogForm, setBlogForm] = useState({ ...EMPTY_BLOG });
  const [faqForm, setFaqForm] = useState({ ...EMPTY_FAQ });

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(blogForm._id);
    const res = await fetch("/api/admin/blogs", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isEdit ? { id: blogForm._id, ...blogForm } : blogForm),
    });
    if (res.ok) {
      showToast(isEdit ? "Travelog updated!" : "Travelog published!");
      setBlogForm({ ...EMPTY_BLOG });
      onRefresh();
    } else {
      showToast("Failed to save blog", "error");
    }
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(faqForm._id);
    const res = await fetch("/api/admin/faqs", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isEdit ? { id: faqForm._id, ...faqForm } : faqForm),
    });
    if (res.ok) {
      showToast(isEdit ? "FAQ updated!" : "FAQ added!");
      setFaqForm({ ...EMPTY_FAQ });
      onRefresh();
    } else {
      showToast("Failed to save FAQ", "error");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-navy">CMS — Travelogs &amp; FAQs</h1>

      {/* Add / Edit Blog Form */}
      <form onSubmit={handleSaveBlog} className="card-vt grid grid-cols-1 gap-3 p-5 sm:grid-cols-4">
        <p className="text-sm font-bold text-navy sm:col-span-4">
          {blogForm._id ? `Edit Travelog: ${blogForm.title}` : "Publish New Travelog"}
        </p>
        <input
          required
          placeholder="Article Title"
          value={blogForm.title}
          onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs sm:col-span-2"
        />
        <input
          placeholder="Category"
          value={blogForm.category}
          onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs"
        />
        <select
          value={blogForm.status}
          onChange={(e) => setBlogForm({ ...blogForm, status: e.target.value === "draft" ? "draft" : "published" })}
          className="rounded-xl border bg-white px-3 py-2 text-xs"
        >
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <div className="sm:col-span-4">
          <ImageUploadField
            label="Cover Image"
            value={blogForm.coverImage}
            onChange={(url) => setBlogForm({ ...blogForm, coverImage: url })}
            folder="blogs"
            placeholder="/images/figma/raw_11.png"
            fallbackSrc="/images/figma/raw_11.png"
            showToast={showToast}
          />
        </div>
        <input
          placeholder="Short Excerpt"
          value={blogForm.excerpt}
          onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs sm:col-span-4"
        />
        <textarea
          rows={3}
          placeholder="Article content..."
          value={blogForm.content}
          onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs sm:col-span-4"
        />
        <div className="flex flex-wrap gap-2 sm:col-span-4">
          <button type="submit" className="btn-primary min-h-[38px] px-5 text-xs">
            {blogForm._id ? "Update Travelog" : "+ Publish Travelog"}
          </button>
          {blogForm._id && (
            <button
              type="button"
              onClick={() => setBlogForm({ ...EMPTY_BLOG })}
              className="btn-outline min-h-[38px] px-4 text-xs"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card-vt overflow-hidden">
        <div className="border-b px-5 py-3.5 text-sm font-bold text-navy">
          Published &amp; Draft Travelogs ({blogs.length})
        </div>
        <div className="divide-y divide-[#f0f2f7]">
          {blogs.map((b) => (
            <div key={b._id || b.slug} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <img
                  src={b.coverImage || "/images/figma/raw_11.png"}
                  alt={b.title || "Travelog"}
                  className="h-12 w-16 rounded-lg object-cover"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-navy">{b.title}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                        b.status === "draft" ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700"
                      }`}
                    >
                      {b.status || "published"}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted">
                    {b.category} • {b.publishedAt} • By {b.authorName}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/blogs/${b.slug}`} className="text-xs font-bold text-primary hover:underline">
                  View →
                </Link>
                {b._id && (
                  <>
                    <button
                      type="button"
                      aria-label={`Edit ${b.title}`}
                      onClick={() => {
                        setBlogForm({
                          _id: b._id,
                          title: b.title ?? "",
                          category: b.category ?? "Travel Tips",
                          excerpt: b.excerpt ?? "",
                          content: b.content ?? "",
                          coverImage: b.coverImage ?? "",
                          status: b.status === "draft" ? "draft" : "published",
                        });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="text-navy hover:text-primary"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${b.title}`}
                      onClick={() =>
                        onRequestDelete(`blog "${b.title}"`, async () => {
                          const res = await fetch(`/api/admin/blogs?id=${b._id}`, { method: "DELETE" });
                          if (res.ok) {
                            showToast("Blog deleted");
                            onRefresh();
                          } else {
                            showToast("Admin role required", "error");
                          }
                        })
                      }
                      className="text-red-500 hover:text-red-700"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit FAQ Form */}
      <form onSubmit={handleSaveFaq} className="card-vt grid grid-cols-1 gap-3 p-5 sm:grid-cols-4">
        <p className="text-sm font-bold text-navy sm:col-span-4">
          {faqForm._id ? "Edit FAQ" : "Add New FAQ"}
        </p>
        <input
          required
          placeholder="Question"
          value={faqForm.question}
          onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs sm:col-span-2"
        />
        <input
          placeholder="Category"
          value={faqForm.category}
          onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs"
        />
        <label className="flex items-center gap-2 text-xs font-bold text-navy">
          <input
            type="checkbox"
            checked={faqForm.isActive}
            onChange={(e) => setFaqForm({ ...faqForm, isActive: e.target.checked })}
            className="h-4 w-4 accent-primary"
          />
          Active
        </label>
        <textarea
          required
          rows={2}
          placeholder="Answer..."
          value={faqForm.answer}
          onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs sm:col-span-4"
        />
        <div className="flex flex-wrap gap-2 sm:col-span-4">
          <button type="submit" className="btn-primary min-h-[38px] px-5 text-xs">
            {faqForm._id ? "Update FAQ" : "+ Add FAQ"}
          </button>
          {faqForm._id && (
            <button
              type="button"
              onClick={() => setFaqForm({ ...EMPTY_FAQ })}
              className="btn-outline min-h-[38px] px-4 text-xs"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card-vt p-5">
        <h2 className="text-sm font-bold text-navy">All FAQs ({faqs.length})</h2>
        <div className="mt-3 space-y-2.5 text-xs">
          {faqs.map((f, i) => (
            <div key={f._id || i} className="flex items-start justify-between gap-3 rounded-xl bg-[#f8f9fc] p-3.5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-navy">{f.question}</p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-muted">
                    {f.category || "General"}
                  </span>
                  {f.isActive === false && (
                    <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="mt-1 text-gray-600">{f.answer}</p>
              </div>
              {f._id && (
                <div className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Edit FAQ"
                    onClick={() =>
                      setFaqForm({
                        _id: f._id,
                        question: f.question ?? "",
                        answer: f.answer ?? "",
                        category: f.category ?? "General",
                        isActive: f.isActive !== false,
                      })
                    }
                    className="text-navy hover:text-primary"
                  >
                    <FontAwesomeIcon icon={faPenToSquare} className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete FAQ"
                    onClick={() =>
                      onRequestDelete(`FAQ "${f.question}"`, async () => {
                        const res = await fetch(`/api/admin/faqs?id=${f._id}`, { method: "DELETE" });
                        if (res.ok) {
                          showToast("FAQ deleted");
                          onRefresh();
                        } else {
                          showToast("Admin role required", "error");
                        }
                      })
                    }
                    className="text-red-500 hover:text-red-700"
                  >
                    <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
