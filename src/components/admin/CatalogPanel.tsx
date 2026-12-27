"use client";

import { useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHotel,
  faCompass,
  faCar,
  faPlus,
  faPenToSquare,
  faTrash,
  faMagnifyingGlass,
  faStar,
  faRotate,
  faXmark,
  faClock,
  faUsers,
  faFire,
  faCircleCheck,
} from "@fortawesome/free-solid-svg-icons";
import { formatPrice, type CurrencyCode } from "@/lib/utils";
import { ImageUploadField } from "./ImageUploadField";
import { TravelLoader } from "@/components/TravelLoader";

type CatalogKind = "hotel" | "activity" | "transfer";

interface Props {
  currency: CurrencyCode;
  showToast: (msg: string, type?: "success" | "error") => void;
  onRequestDelete: (label: string, onConfirm: () => Promise<void>) => void;
}

const DEFAULT_HOTEL = {
  _id: "",
  name: "",
  city: "",
  country: "",
  starRating: 4,
  address: "",
  image: "/images/figma/raw_15.png",
  amenitiesText: "Wi-Fi, Breakfast, Pool",
  pricePerNightBase: 5500,
  rating: 4.5,
  isActive: true,
};

const DEFAULT_ACTIVITY = {
  _id: "",
  name: "",
  city: "",
  country: "",
  category: "Sightseeing",
  durationHours: 3,
  image: "/images/figma/raw_12.png",
  description: "",
  pricePerPersonBase: 2500,
  rating: 4.6,
  isPopular: false,
  isActive: true,
};

const DEFAULT_TRANSFER = {
  _id: "",
  title: "",
  city: "",
  vehicleType: "Private Sedan",
  transferMode: "private" as "private" | "shared" | "ferry" | "flight",
  capacity: 4,
  description: "",
  image: "/images/figma/raw_19.png",
  priceBase: 1800,
};

export function CatalogPanel({ currency, showToast, onRequestDelete }: Props) {
  const [tab, setTabState] = useState<CatalogKind>("hotel");

  const setTab = (next: CatalogKind) => {
    setTabState(next);
    try {
      window.localStorage.setItem("nimo_catalog_tab", next);
      const url = new URL(window.location.href);
      url.searchParams.set("catalog", next);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("catalog");
      const saved = fromUrl || window.localStorage.getItem("nimo_catalog_tab");
      if (saved === "hotel" || saved === "activity" || saved === "transfer") setTabState(saved);
    } catch {}
  }, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("all");

  const [hotels, setHotels] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);

  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hotelForm, setHotelForm] = useState({ ...DEFAULT_HOTEL });
  const [activityForm, setActivityForm] = useState({ ...DEFAULT_ACTIVITY });
  const [transferForm, setTransferForm] = useState({ ...DEFAULT_TRANSFER });

  const loadCatalog = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/catalog", { cache: "no-store" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d?.error || "Failed to load trip planner catalog.");
        return;
      }
      const d = await res.json();
      setHotels(Array.isArray(d?.hotels) ? d.hotels : []);
      setActivities(Array.isArray(d?.activities) ? d.activities : []);
      setTransfers(Array.isArray(d?.transfers) ? d.transfers : []);
    } catch {
      setError("Network error while loading catalog.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const currentList = useMemo(() => {
    if (tab === "hotel") return hotels;
    if (tab === "activity") return activities;
    return transfers;
  }, [tab, hotels, activities, transfers]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    for (const item of currentList) {
      const c = String(item?.city ?? "").trim();
      if (c) set.add(c);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [currentList]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return currentList.filter((item) => {
      if (cityFilter !== "all" && String(item?.city ?? "").toLowerCase() !== cityFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const haystack = `${item?.name ?? ""} ${item?.title ?? ""} ${item?.city ?? ""} ${item?.country ?? ""} ${item?.category ?? ""} ${item?.vehicleType ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [currentList, search, cityFilter]);

  const openCreate = () => {
    if (tab === "hotel") setHotelForm({ ...DEFAULT_HOTEL });
    else if (tab === "activity") setActivityForm({ ...DEFAULT_ACTIVITY });
    else setTransferForm({ ...DEFAULT_TRANSFER });
    setFormOpen(true);
  };

  const openEdit = (item: any) => {
    if (tab === "hotel") {
      setHotelForm({
        _id: item?._id ?? "",
        name: item?.name ?? "",
        city: item?.city ?? "",
        country: item?.country ?? "",
        starRating: Math.round(Number(item?.starRating) || 4),
        address: item?.address ?? "",
        image: item?.image || "/images/figma/raw_15.png",
        amenitiesText: Array.isArray(item?.amenities) ? item.amenities.join(", ") : "",
        pricePerNightBase: Math.round(Number(item?.pricePerNightBase) || 0),
        rating: Number(item?.rating) || 4.5,
        isActive: item?.isActive !== false,
      });
    } else if (tab === "activity") {
      setActivityForm({
        _id: item?._id ?? "",
        name: item?.name ?? "",
        city: item?.city ?? "",
        country: item?.country ?? "",
        category: item?.category ?? "Sightseeing",
        durationHours: Math.round(Number(item?.durationHours) || 3),
        image: item?.image || "/images/figma/raw_12.png",
        description: item?.description ?? "",
        pricePerPersonBase: Math.round(Number(item?.pricePerPersonBase) || 0),
        rating: Number(item?.rating) || 4.6,
        isPopular: Boolean(item?.isPopular),
        isActive: item?.isActive !== false,
      });
    } else {
      setTransferForm({
        _id: item?._id ?? "",
        title: item?.title ?? "",
        city: item?.city ?? "",
        vehicleType: item?.vehicleType ?? "Private Sedan",
        transferMode: (["private", "shared", "ferry", "flight"].includes(item?.transferMode) ? item.transferMode : "private"),
        capacity: Math.round(Number(item?.capacity) || 4),
        description: item?.description ?? "",
        image: item?.image || "/images/figma/raw_19.png",
        priceBase: Math.round(Number(item?.priceBase) || 0),
      });
    }
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let payload: Record<string, unknown> = { kind: tab };
      let isEdit = false;

      if (tab === "hotel") {
        isEdit = Boolean(hotelForm._id);
        payload = {
          kind: "hotel",
          ...(isEdit ? { id: hotelForm._id } : {}),
          name: hotelForm.name,
          city: hotelForm.city,
          country: hotelForm.country || hotelForm.city,
          starRating: Math.round(Number(hotelForm.starRating) || 4),
          address: hotelForm.address,
          image: hotelForm.image || "/images/figma/raw_15.png",
          amenities: hotelForm.amenitiesText
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
          pricePerNightBase: Math.round(Number(hotelForm.pricePerNightBase) || 0),
          rating: Number(hotelForm.rating) || 4.5,
          isActive: hotelForm.isActive,
        };
      } else if (tab === "activity") {
        isEdit = Boolean(activityForm._id);
        payload = {
          kind: "activity",
          ...(isEdit ? { id: activityForm._id } : {}),
          name: activityForm.name,
          city: activityForm.city,
          country: activityForm.country || activityForm.city,
          category: activityForm.category,
          durationHours: Math.round(Number(activityForm.durationHours) || 3),
          image: activityForm.image || "/images/figma/raw_12.png",
          description: activityForm.description,
          pricePerPersonBase: Math.round(Number(activityForm.pricePerPersonBase) || 0),
          rating: Number(activityForm.rating) || 4.6,
          isPopular: activityForm.isPopular,
          isActive: activityForm.isActive,
        };
      } else {
        isEdit = Boolean(transferForm._id);
        payload = {
          kind: "transfer",
          ...(isEdit ? { id: transferForm._id } : {}),
          title: transferForm.title,
          city: transferForm.city,
          vehicleType: transferForm.vehicleType,
          transferMode: transferForm.transferMode,
          capacity: Math.round(Number(transferForm.capacity) || 4),
          description: transferForm.description,
          image: transferForm.image || "/images/figma/raw_19.png",
          priceBase: Math.round(Number(transferForm.priceBase) || 0),
        };
      }

      const res = await fetch("/api/admin/catalog", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast(isEdit ? "Catalog item updated & planner cache refreshed!" : "Catalog item created!");
        setFormOpen(false);
        loadCatalog();
      } else {
        const d = await res.json().catch(() => ({}));
        showToast(d?.error || "Failed to save catalog item", "error");
      }
    } catch {
      showToast("Network error saving item", "error");
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (item: any, field: "isActive" | "isPopular") => {
    if (!item?._id) return;
    const res = await fetch("/api/admin/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: tab, id: item._id, [field]: !item[field] }),
    });
    if (res.ok) {
      showToast("Status updated & planner cache refreshed");
      loadCatalog();
    } else {
      showToast("Could not update item", "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Planner Catalog</h1>
          <p className="text-xs text-muted">
            Manage hotels, activities &amp; transfers powering the live /plan-trip builder
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadCatalog}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-4 py-2 text-xs font-bold text-navy hover:bg-[#f8f9fc]"
          >
            <FontAwesomeIcon icon={faRotate} className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-4 py-2 text-xs"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" />
            Add {tab === "hotel" ? "Hotel" : tab === "activity" ? "Activity" : "Transfer"}
          </button>
        </div>
      </div>

      {/* Category Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-[#e3e6ee]">
          {([
            { id: "hotel", label: `Hotels (${hotels.length})`, icon: faHotel },
            { id: "activity", label: `Activities (${activities.length})`, icon: faCompass },
            { id: "transfer", label: `Transfers (${transfers.length})`, icon: faCar },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setCityFilter("all");
                setFormOpen(false);
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                tab === t.id ? "bg-primary text-white shadow-pill" : "text-gray-600 hover:text-navy"
              }`}
            >
              <FontAwesomeIcon icon={t.icon} className="h-3.5 w-3.5" aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, city..."
              className="min-h-[38px] rounded-full border border-[#e3e6ee] bg-white pl-8 pr-4 text-xs outline-none focus:border-primary"
            />
          </div>
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by city"
            className="min-h-[38px] rounded-full border border-[#e3e6ee] bg-white px-3.5 text-xs font-semibold text-navy"
          >
            <option value="all">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Add / Edit Inline Form */}
      {formOpen && (
        <form onSubmit={handleSubmit} className="card-vt space-y-4 border-2 border-primary/20 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-navy">
              {tab === "hotel"
                ? hotelForm._id ? "Edit Hotel" : "Add New Hotel"
                : tab === "activity"
                ? activityForm._id ? "Edit Activity" : "Add New Activity"
                : transferForm._id ? "Edit Transfer" : "Add New Transfer"}
            </h2>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Close form" className="text-muted hover:text-navy">
              <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {tab === "hotel" && (
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block font-bold text-navy">Hotel Name *</label>
                <input required value={hotelForm.name} onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="e.g. Burj Vista Grand" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">City *</label>
                <input required value={hotelForm.city} onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="e.g. Dubai" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Country</label>
                <input value={hotelForm.country} onChange={(e) => setHotelForm({ ...hotelForm, country: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="e.g. UAE" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Price / Night (INR) *</label>
                <input required type="number" min={0} step={1} value={hotelForm.pricePerNightBase} onChange={(e) => setHotelForm({ ...hotelForm, pricePerNightBase: Math.round(Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Star Rating (1–5)</label>
                <select value={hotelForm.starRating} onChange={(e) => setHotelForm({ ...hotelForm, starRating: Number(e.target.value) || 4 })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2">
                  {[3, 4, 5, 2, 1].map((s) => <option key={s} value={s}>{s} Star</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Guest Rating</label>
                <input type="number" min={1} max={5} step={0.1} value={hotelForm.rating} onChange={(e) => setHotelForm({ ...hotelForm, rating: Number(e.target.value) || 4.5 })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <ImageUploadField
                  label="Hotel Image"
                  value={hotelForm.image}
                  onChange={(url) => setHotelForm({ ...hotelForm, image: url })}
                  folder="catalog"
                  placeholder="/images/figma/raw_15.png"
                  fallbackSrc="/images/figma/raw_15.png"
                  showToast={showToast}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-navy">Address</label>
                <input value={hotelForm.address} onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="Street / area" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-navy">Amenities (comma-separated)</label>
                <input value={hotelForm.amenitiesText} onChange={(e) => setHotelForm({ ...hotelForm, amenitiesText: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="Wi-Fi, Breakfast, Pool" />
              </div>
              <label className="flex items-center gap-2 font-bold text-navy sm:col-span-2">
                <input type="checkbox" checked={hotelForm.isActive} onChange={(e) => setHotelForm({ ...hotelForm, isActive: e.target.checked })} className="h-4 w-4 accent-primary" />
                Active in Trip Planner
              </label>
            </div>
          )}

          {tab === "activity" && (
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block font-bold text-navy">Activity Name *</label>
                <input required value={activityForm.name} onChange={(e) => setActivityForm({ ...activityForm, name: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="e.g. Desert Safari" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">City *</label>
                <input required value={activityForm.city} onChange={(e) => setActivityForm({ ...activityForm, city: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="e.g. Dubai" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Country</label>
                <input value={activityForm.country} onChange={(e) => setActivityForm({ ...activityForm, country: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Price / Person (INR) *</label>
                <input required type="number" min={0} step={1} value={activityForm.pricePerPersonBase} onChange={(e) => setActivityForm({ ...activityForm, pricePerPersonBase: Math.round(Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Category</label>
                <input value={activityForm.category} onChange={(e) => setActivityForm({ ...activityForm, category: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="Sightseeing, Adventure..." />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Duration (Hours)</label>
                <input type="number" min={1} step={1} value={activityForm.durationHours} onChange={(e) => setActivityForm({ ...activityForm, durationHours: Math.round(Number(e.target.value) || 3) })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <ImageUploadField
                  label="Activity Image"
                  value={activityForm.image}
                  onChange={(url) => setActivityForm({ ...activityForm, image: url })}
                  folder="catalog"
                  placeholder="/images/figma/raw_12.png"
                  fallbackSrc="/images/figma/raw_12.png"
                  showToast={showToast}
                />
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block font-bold text-navy">Description</label>
                <textarea rows={2} value={activityForm.description} onChange={(e) => setActivityForm({ ...activityForm, description: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div className="flex flex-wrap gap-5 sm:col-span-4">
                <label className="flex items-center gap-2 font-bold text-navy">
                  <input type="checkbox" checked={activityForm.isPopular} onChange={(e) => setActivityForm({ ...activityForm, isPopular: e.target.checked })} className="h-4 w-4 accent-primary" />
                  Mark as Popular
                </label>
                <label className="flex items-center gap-2 font-bold text-navy">
                  <input type="checkbox" checked={activityForm.isActive} onChange={(e) => setActivityForm({ ...activityForm, isActive: e.target.checked })} className="h-4 w-4 accent-primary" />
                  Active in Trip Planner
                </label>
              </div>
            </div>
          )}

          {tab === "transfer" && (
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block font-bold text-navy">Transfer Title *</label>
                <input required value={transferForm.title} onChange={(e) => setTransferForm({ ...transferForm, title: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="e.g. DXB Airport Pickup" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">City *</label>
                <input required value={transferForm.city} onChange={(e) => setTransferForm({ ...transferForm, city: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="e.g. Dubai" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Price (INR) *</label>
                <input required type="number" min={0} step={1} value={transferForm.priceBase} onChange={(e) => setTransferForm({ ...transferForm, priceBase: Math.round(Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Vehicle Type</label>
                <input value={transferForm.vehicleType} onChange={(e) => setTransferForm({ ...transferForm, vehicleType: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" placeholder="Sedan, SUV, Speedboat..." />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Mode</label>
                <select value={transferForm.transferMode} onChange={(e) => setTransferForm({ ...transferForm, transferMode: e.target.value as any })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2">
                  <option value="private">Private</option>
                  <option value="shared">Shared</option>
                  <option value="ferry">Ferry</option>
                  <option value="flight">Flight</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Capacity (Pax)</label>
                <input type="number" min={1} step={1} value={transferForm.capacity} onChange={(e) => setTransferForm({ ...transferForm, capacity: Math.round(Number(e.target.value) || 4) })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-navy">Description</label>
                <input value={transferForm.description} onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2" />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <ImageUploadField
                  label="Transfer Image"
                  value={transferForm.image}
                  onChange={(url) => setTransferForm({ ...transferForm, image: url })}
                  folder="catalog"
                  placeholder="/images/figma/raw_19.png"
                  fallbackSrc="/images/figma/raw_19.png"
                  showToast={showToast}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button type="submit" disabled={saving} className="btn-primary min-h-[40px] px-5 text-xs disabled:opacity-60">
              {saving ? "Saving..." : "Save Catalog Item"}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} className="btn-outline min-h-[40px] px-4 text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Loading / Error / Empty / Grid */}
      {loading ? (
        <div className="card-vt">
          <TravelLoader
            label="Loading planner catalog..."
            sublabel="Fetching hotels, activities & transfers"
          />
        </div>
      ) : error ? (
        <div className="card-vt flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-xs font-semibold text-red-600">{error}</p>
          <button type="button" onClick={loadCatalog} className="btn-outline text-xs">Retry</button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="card-vt py-12 text-center text-xs text-muted">
          No {tab === "hotel" ? "hotels" : tab === "activity" ? "activities" : "transfers"} match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => (
            <div key={item?._id} className="card-vt flex flex-col overflow-hidden">
              <div className="relative h-36 bg-[#f3f5fa]">
                <img
                  src={item?.image || (tab === "hotel" ? "/images/figma/raw_15.png" : tab === "activity" ? "/images/figma/raw_12.png" : "/images/figma/raw_19.png")}
                  alt={item?.name || item?.title || "Catalog item"}
                  className="h-full w-full object-cover"
                />
                {tab !== "transfer" && (
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      item?.isActive !== false ? "bg-green-600 text-white" : "bg-gray-600 text-white"
                    }`}
                  >
                    {item?.isActive !== false ? "Active" : "Hidden"}
                  </span>
                )}
                {tab === "activity" && item?.isPopular && (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-white">
                    <FontAwesomeIcon icon={faFire} className="h-2.5 w-2.5" aria-hidden="true" />
                    Popular
                  </span>
                )}
                {tab === "transfer" && (
                  <span className="absolute left-3 top-3 rounded-full bg-navy/90 px-2.5 py-0.5 text-[10px] font-bold capitalize text-white">
                    {item?.transferMode || "private"}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-navy">{item?.name || item?.title || "Untitled"}</p>
                    <p className="text-[11px] text-muted">
                      {item?.city || "—"}
                      {item?.country ? `, ${item.country}` : ""}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold text-primary">
                    {formatPrice(
                      Number(tab === "hotel" ? item?.pricePerNightBase : tab === "activity" ? item?.pricePerPersonBase : item?.priceBase) || 0,
                      currency
                    )}
                    <span className="block text-right text-[10px] font-medium text-muted">
                      {tab === "hotel" ? "/ night" : tab === "activity" ? "/ person" : "/ trip"}
                    </span>
                  </p>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-gray-600">
                  {tab === "hotel" && (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-peach/60 px-2 py-0.5 font-semibold text-primary">
                        <FontAwesomeIcon icon={faStar} className="h-2.5 w-2.5" aria-hidden="true" />
                        {Number(item?.starRating) || 4} Star
                      </span>
                      <span className="rounded-lg bg-[#f3f5fa] px-2 py-0.5 font-semibold text-navy">
                        {Number(item?.rating) || 4.5}/5
                      </span>
                    </>
                  )}
                  {tab === "activity" && (
                    <>
                      <span className="rounded-lg bg-[#f3f5fa] px-2 py-0.5 font-semibold text-navy">
                        {item?.category || "Sightseeing"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-peach/60 px-2 py-0.5 font-semibold text-primary">
                        <FontAwesomeIcon icon={faClock} className="h-2.5 w-2.5" aria-hidden="true" />
                        {Number(item?.durationHours) || 3}h
                      </span>
                    </>
                  )}
                  {tab === "transfer" && (
                    <>
                      <span className="rounded-lg bg-[#f3f5fa] px-2 py-0.5 font-semibold text-navy">
                        {item?.vehicleType || "Sedan"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-peach/60 px-2 py-0.5 font-semibold text-primary">
                        <FontAwesomeIcon icon={faUsers} className="h-2.5 w-2.5" aria-hidden="true" />
                        Max {Number(item?.capacity) || 4}
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#f0f2f7] pt-3 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    {tab !== "transfer" && (
                      <button
                        type="button"
                        onClick={() => quickToggle(item, "isActive")}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#e3e6ee] px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-[#f8f9fc]"
                      >
                        <FontAwesomeIcon icon={faCircleCheck} className="h-3 w-3 text-green-600" aria-hidden="true" />
                        {item?.isActive !== false ? "Hide" : "Activate"}
                      </button>
                    )}
                    {tab === "activity" && (
                      <button
                        type="button"
                        onClick={() => quickToggle(item, "isPopular")}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[#e3e6ee] px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-[#f8f9fc]"
                      >
                        <FontAwesomeIcon icon={faFire} className="h-3 w-3 text-primary" aria-hidden="true" />
                        {item?.isPopular ? "Unfeature" : "Popular"}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item?.name || item?.title}`}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-navy/5 px-2.5 py-1 text-[11px] font-bold text-navy hover:bg-navy hover:text-white"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} className="h-3 w-3" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item?.name || item?.title}`}
                      onClick={() =>
                        onRequestDelete(`${tab} "${item?.name || item?.title}"`, async () => {
                          const res = await fetch(`/api/admin/catalog?kind=${tab}&id=${item._id}`, {
                            method: "DELETE",
                          });
                          if (res.ok) {
                            showToast("Catalog item deleted");
                            loadCatalog();
                          } else {
                            const d = await res.json().catch(() => ({}));
                            showToast(d?.error || "Admin role required", "error");
                          }
                        })
                      }
                      className="inline-flex min-h-[32px] items-center rounded-full bg-red-50 px-2.5 py-1 text-red-600 hover:bg-red-600 hover:text-white"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
