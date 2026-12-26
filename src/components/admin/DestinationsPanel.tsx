"use client";

import { useState, type ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFire, faStar, faPenToSquare, faTrash } from "@fortawesome/free-solid-svg-icons";
import { ImageUploadField } from "./ImageUploadField";

interface Props {
  destinations: any[];
  exportControls: ReactNode;
  showToast: (msg: string, type?: "success" | "error") => void;
  onRefresh: () => void;
  onRequestDelete: (label: string, onConfirm: () => Promise<void>) => void;
}

const EMPTY_DEST = {
  _id: "",
  name: "",
  country: "",
  region: "asia",
  tourCount: 10,
  thumbnail: "",
  description: "",
  isTrending: false,
  isFeatured: false,
};

export function DestinationsPanel({
  destinations,
  exportControls,
  showToast,
  onRefresh,
  onRequestDelete,
}: Props) {
  const [form, setForm] = useState({ ...EMPTY_DEST });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(form._id);
    const body = {
      ...(isEdit ? { id: form._id } : {}),
      name: form.name,
      country: form.country,
      region: form.region,
      tourCount: Math.round(Number(form.tourCount) || 0),
      thumbnail: form.thumbnail || undefined,
      heroImage: form.thumbnail || undefined,
      description: form.description,
      isTrending: form.isTrending,
      isFeatured: form.isFeatured,
    };
    const res = await fetch("/api/admin/destinations", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      showToast(isEdit ? "Destination updated!" : "Destination added!");
      setForm({ ...EMPTY_DEST });
      onRefresh();
    } else {
      showToast("Failed to save destination", "error");
    }
  };

  const toggleFlag = async (id: string, field: "isTrending" | "isFeatured", nextValue: boolean) => {
    const res = await fetch("/api/admin/destinations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, [field]: nextValue }),
    });
    if (res.ok) {
      showToast(`${field === "isTrending" ? "Trending" : "Featured"} updated`);
      onRefresh();
    } else {
      showToast("Update failed", "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy">Destinations ({destinations.length})</h1>
        {exportControls}
      </div>

      <form onSubmit={handleSubmit} className="card-vt grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <p className="text-sm font-bold text-navy sm:col-span-2 lg:col-span-4">
          {form._id ? `Edit Destination: ${form.name}` : "Add New Destination"}
        </p>
        <input
          required
          placeholder="Name (e.g. Bali)"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs"
        />
        <input
          required
          placeholder="Country"
          value={form.country}
          onChange={(e) => setForm({ ...form, country: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs"
        />
        <select
          value={form.region}
          onChange={(e) => setForm({ ...form, region: e.target.value })}
          className="rounded-xl border bg-white px-3 py-2 text-xs"
        >
          <option value="asia">Asia</option>
          <option value="europe">Europe</option>
          <option value="middle-east">Middle East</option>
          <option value="americas">Americas</option>
          <option value="africa">Africa</option>
          <option value="oceania">Oceania</option>
        </select>
        <input
          type="number"
          min={0}
          step={1}
          placeholder="Tour Count"
          value={form.tourCount}
          onChange={(e) => setForm({ ...form, tourCount: Math.round(Number(e.target.value) || 0) })}
          className="rounded-xl border px-3 py-2 text-xs"
        />
        <div className="sm:col-span-2 lg:col-span-4">
          <ImageUploadField
            label="Destination Image"
            value={form.thumbnail}
            onChange={(url) => setForm({ ...form, thumbnail: url })}
            folder="destinations"
            placeholder="/images/figma/extra_6.jpeg"
            fallbackSrc="/images/figma/raw_20.png"
            showToast={showToast}
          />
        </div>
        <input
          placeholder="Short description (optional)"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="rounded-xl border px-3 py-2 text-xs sm:col-span-2 lg:col-span-4"
        />
        <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-navy sm:col-span-2">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={form.isTrending}
              onChange={(e) => setForm({ ...form, isTrending: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            Trending
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            Featured
          </label>
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:justify-end">
          {form._id && (
            <button
              type="button"
              onClick={() => setForm({ ...EMPTY_DEST })}
              className="btn-outline min-h-[38px] px-4 text-xs"
            >
              Cancel
            </button>
          )}
          <button type="submit" className="btn-primary min-h-[38px] px-5 text-xs">
            {form._id ? "Update Destination" : "+ Add Destination"}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {destinations.map((d) => (
          <div key={d._id || d.slug} className="card-vt flex flex-col overflow-hidden">
            <div className="relative h-36 w-full">
              <img
                src={d.thumbnail || d.heroImage || "/images/figma/raw_20.png"}
                alt={d.name || "Destination"}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
                {d.isTrending && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                    <FontAwesomeIcon icon={faFire} className="h-2.5 w-2.5" aria-hidden="true" />
                    Trending
                  </span>
                )}
                {d.isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2 py-0.5 text-[10px] font-bold text-white">
                    <FontAwesomeIcon icon={faStar} className="h-2.5 w-2.5" aria-hidden="true" />
                    Featured
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold text-navy">{d.name}</p>
                  <p className="text-xs capitalize text-muted">
                    {d.country} • {d.region}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-primary">{Number(d.tourCount) || 0}+ Tours</p>
                </div>
                {d._id && (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Edit ${d.name}`}
                      onClick={() => {
                        setForm({
                          _id: d._id,
                          name: d.name ?? "",
                          country: d.country ?? "",
                          region: d.region ?? "asia",
                          tourCount: Math.round(Number(d.tourCount) || 0),
                          thumbnail: d.thumbnail ?? d.heroImage ?? "",
                          description: d.description ?? "",
                          isTrending: Boolean(d.isTrending),
                          isFeatured: Boolean(d.isFeatured),
                        });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="text-navy hover:text-primary"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${d.name}`}
                      onClick={() =>
                        onRequestDelete(`destination "${d.name}"`, async () => {
                          const res = await fetch(`/api/admin/destinations?id=${d._id}`, { method: "DELETE" });
                          if (res.ok) {
                            showToast("Destination deleted");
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
              {d._id && (
                <div className="mt-auto flex flex-wrap gap-1.5 border-t border-[#f0f2f7] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleFlag(d._id, "isTrending", !d.isTrending)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      d.isTrending ? "bg-peach text-primary" : "bg-[#f3f5fa] text-gray-600 hover:bg-peach/60"
                    }`}
                  >
                    {d.isTrending ? "Trending ON" : "+ Trending"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlag(d._id, "isFeatured", !d.isFeatured)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      d.isFeatured ? "bg-navy text-white" : "bg-[#f3f5fa] text-gray-600 hover:bg-navy/10"
                    }`}
                  >
                    {d.isFeatured ? "Featured ON" : "+ Featured"}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
