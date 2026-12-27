"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faTrash,
  faFloppyDisk,
  faXmark,
  faChevronDown,
  faChevronUp,
  faBuilding,
  faCar,
  faUtensils,
  faCompass,
  faNoteSticky,
  faCloudArrowUp,
  faCircleCheck,
  faSpinner,
  faGripVertical,
  faArrowUp,
  faArrowDown,
} from "@fortawesome/free-solid-svg-icons";
import { ImageUploadField } from "./ImageUploadField";

const TARGET_COVER_W = 1200;
const TARGET_COVER_H = 798;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function loadImageDimensions(file: File): Promise<{ img: HTMLImageElement; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ img, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image file."));
    };
    img.src = objectUrl;
  });
}

async function cropImageTo1200x798(file: File): Promise<{ file: File; width: number; height: number; original: string }> {
  const { img, width, height } = await loadImageDimensions(file);
  const original = `${width}×${height}`;

  if (width === TARGET_COVER_W && height === TARGET_COVER_H) {
    return { file, width, height, original };
  }

  const canvas = document.createElement("canvas");
  canvas.width = TARGET_COVER_W;
  canvas.height = TARGET_COVER_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable.");
  }

  // Center cover-crop matching exact 1200x798 aspect ratio
  const targetRatio = TARGET_COVER_W / TARGET_COVER_H;
  const srcRatio = width / Math.max(1, height);
  let sx = 0;
  let sy = 0;
  let sw = width;
  let sh = height;

  if (srcRatio > targetRatio) {
    sw = Math.round(height * targetRatio);
    sx = Math.round((width - sw) / 2);
  } else {
    sh = Math.round(width / targetRatio);
    sy = Math.round((height - sh) / 2);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, TARGET_COVER_W, TARGET_COVER_H);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.88)
  );
  if (!blob) {
    throw new Error("Failed to resize image.");
  }
  const baseName = (file.name || "cover").replace(/\.[^/.]+$/, "");
  const resizedFile = new File([blob], `${baseName}-1200x798.jpg`, { type: "image/jpeg" });
  return { file: resizedFile, width: TARGET_COVER_W, height: TARGET_COVER_H, original };
}

interface ItineraryItem {
  type: "hotel" | "activity" | "transfer" | "meal" | "note";
  title: string;
  subtitle?: string;
  description?: string;
  duration?: string;
  image?: string;
  priceBase?: number;
}

interface ItineraryDay {
  dayNumber: number;
  dateLabel?: string;
  city: string;
  title: string;
  summary?: string;
  items: ItineraryItem[];
}

export interface FullPackageDraft {
  _id?: string;
  slug?: string;
  title: string;
  summary: string;
  destinationName: string;
  destinationSlug: string;
  cityBreakdown: string[];
  routeSummary: string;
  themes: string[];
  packageType: "customizable" | "group";
  hotelStarCategory: number;
  isPremium: boolean;
  isBestseller: boolean;
  isOffer: boolean;
  isPopular: boolean;
  isSpecial: boolean;
  freeCancellation: boolean;
  discountPercent: number;
  nights: number;
  days: number;
  basePricePerPerson: number;
  originalPricePerPerson: number;
  taxPercent: number;
  coverImage: string;
  gallery: string[];
  counts: { hotels: number; transfers: number; meals: number; activities: number };
  highlights: string[];
  includes: string[];
  excludes: string[];
  termsAndConditions: string[];
  itineraryDays: ItineraryDay[];
  status: "draft" | "published" | "archived";
}

const ALL_THEMES = ["honeymoon", "family", "beach", "adventure", "culture", "offbeat"];

const QUICK_IMAGES = [
  "/images/figma/extra_6.jpeg",
  "/images/figma/extra_3.jpeg",
  "/images/figma/extra_4.jpeg",
  "/images/figma/raw_20.png",
  "/images/figma/raw_19.png",
  "/images/figma/raw_2.jpeg",
  "/images/figma/raw_10.png",
  "/images/figma/raw_11.png",
  "/images/figma/raw_6.png",
];

export function createEmptyPackageDraft(): FullPackageDraft {
  return {
    title: "",
    summary: "",
    destinationName: "Dubai",
    destinationSlug: "dubai",
    cityBreakdown: ["Dubai"],
    routeSummary: "4 Nights Dubai",
    themes: ["family"],
    packageType: "customizable",
    hotelStarCategory: 4,
    isPremium: false,
    isBestseller: false,
    isOffer: false,
    isPopular: true,
    isSpecial: false,
    freeCancellation: true,
    discountPercent: 15,
    nights: 4,
    days: 5,
    basePricePerPerson: 55000,
    originalPricePerPerson: 65000,
    taxPercent: 5,
    coverImage: "/images/figma/extra_6.jpeg",
    gallery: ["/images/figma/extra_6.jpeg", "/images/figma/extra_3.jpeg", "/images/figma/raw_6.png"],
    counts: { hotels: 1, transfers: 2, meals: 4, activities: 3 },
    highlights: ["4-Star Central Hotel", "Private Airport Transfers", "24×7 Concierge Support"],
    includes: ["4 nights hotel accommodation", "Daily buffet breakfast", "Private airport pickup & drop"],
    excludes: ["International airfare & visa fees", "Personal expenses"],
    termsAndConditions: ["25% advance required to confirm booking.", "Free cancellation up to 21 days prior."],
    itineraryDays: [
      {
        dayNumber: 1,
        dateLabel: "DAY 01",
        city: "Dubai",
        title: "Arrival & Leisure Evening",
        summary: "Meet & greet at the airport, transfer to hotel, and relax.",
        items: [
          { type: "transfer", title: "Private Airport Transfer", subtitle: "Airport to Hotel", duration: "45 mins" },
          { type: "hotel", title: "Hotel Check-in", subtitle: "4-Star Central Stay" },
        ],
      },
    ],
    status: "published",
  };
}

export function normalizePackageToDraft(pkg: any): FullPackageDraft {
  const nights = Math.max(1, Number(pkg?.nights) || 4);
  return {
    _id: pkg?._id,
    slug: pkg?.slug,
    title: String(pkg?.title ?? ""),
    summary: String(pkg?.summary ?? ""),
    destinationName: String(pkg?.destinationName ?? ""),
    destinationSlug: String(pkg?.destinationSlug ?? ""),
    cityBreakdown: Array.isArray(pkg?.cityBreakdown) ? pkg.cityBreakdown : [],
    routeSummary: String(pkg?.routeSummary ?? ""),
    themes: Array.isArray(pkg?.themes) ? pkg.themes : [],
    packageType: pkg?.packageType === "group" ? "group" : "customizable",
    hotelStarCategory: Number(pkg?.hotelStarCategory) || 4,
    isPremium: Boolean(pkg?.isPremium),
    isBestseller: Boolean(pkg?.isBestseller),
    isOffer: Boolean(pkg?.isOffer),
    isPopular: Boolean(pkg?.isPopular),
    isSpecial: Boolean(pkg?.isSpecial),
    freeCancellation: pkg?.freeCancellation !== false,
    discountPercent: Math.round(Number(pkg?.discountPercent) || 0),
    nights,
    days: Number(pkg?.days) || nights + 1,
    basePricePerPerson: Math.round(Number(pkg?.basePricePerPerson) || 0),
    originalPricePerPerson: Math.round(Number(pkg?.originalPricePerPerson) || 0),
    taxPercent: Math.round(Number(pkg?.taxPercent) ?? 5),
    coverImage: String(pkg?.coverImage || "/images/figma/extra_6.jpeg"),
    gallery: Array.isArray(pkg?.gallery) ? pkg.gallery : [],
    counts: {
      hotels: Number(pkg?.counts?.hotels) || 1,
      transfers: Number(pkg?.counts?.transfers) || 2,
      meals: Number(pkg?.counts?.meals) || 4,
      activities: Number(pkg?.counts?.activities) || 2,
    },
    highlights: Array.isArray(pkg?.highlights) ? pkg.highlights : [],
    includes: Array.isArray(pkg?.includes) ? pkg.includes : [],
    excludes: Array.isArray(pkg?.excludes) ? pkg.excludes : [],
    termsAndConditions: Array.isArray(pkg?.termsAndConditions) ? pkg.termsAndConditions : [],
    itineraryDays: Array.isArray(pkg?.itineraryDays)
      ? pkg.itineraryDays.map((d: any, idx: number) => ({
          dayNumber: Number(d?.dayNumber) || idx + 1,
          dateLabel: d?.dateLabel || `DAY ${String(idx + 1).padStart(2, "0")}`,
          city: String(d?.city ?? pkg?.destinationName ?? ""),
          title: String(d?.title ?? `Day ${idx + 1}`),
          summary: String(d?.summary ?? ""),
          items: Array.isArray(d?.items)
            ? d.items.map((it: any) => ({
                type: (["hotel", "activity", "transfer", "meal", "note"].includes(it?.type)
                  ? it.type
                  : "activity") as ItineraryItem["type"],
                title: String(it?.title ?? ""),
                subtitle: String(it?.subtitle ?? ""),
                duration: String(it?.duration ?? ""),
                description: String(it?.description ?? ""),
                image: String(it?.image ?? ""),
                priceBase: Number(it?.priceBase) || 0,
              }))
            : [],
        }))
      : [],
    status: (["draft", "published", "archived"].includes(pkg?.status) ? pkg.status : "published") as FullPackageDraft["status"],
  };
}

const linesToArr = (txt: string) =>
  txt
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

const arrToLines = (arr?: string[]) => (Array.isArray(arr) ? arr.join("\n") : "");

export function PackageEditorForm({
  initialDraft,
  mode,
  saving,
  onSave,
  onCancel,
}: {
  initialDraft: FullPackageDraft;
  mode: "create" | "edit";
  saving: boolean;
  onSave: (draft: FullPackageDraft) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<FullPackageDraft>(initialDraft);
  const [tab, setTabState] = useState<"basics" | "media" | "copy" | "itinerary">("basics");
  const [expandedDay, setExpandedDayState] = useState<number>(0);

  const setTab = (next: "basics" | "media" | "copy" | "itinerary") => {
    setTabState(next);
    try { window.localStorage.setItem("nimo_pkg_tab", next); } catch {}
  };

  const setExpandedDay = (next: number) => {
    setExpandedDayState(next);
    try { window.localStorage.setItem("nimo_pkg_day", String(next)); } catch {}
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedTab = window.localStorage.getItem("nimo_pkg_tab");
      if (savedTab === "basics" || savedTab === "media" || savedTab === "copy" || savedTab === "itinerary") {
        setTabState(savedTab);
      }
      const rawDay = window.localStorage.getItem("nimo_pkg_day");
      if (rawDay !== null && rawDay !== "") {
        const savedDay = Number(rawDay);
        const maxDay = (Array.isArray(initialDraft?.itineraryDays) ? initialDraft.itineraryDays.length : 0) - 1;
        if (Number.isInteger(savedDay) && savedDay >= -1 && savedDay <= maxDay) {
          setExpandedDayState(savedDay);
        }
      }
    } catch {}
  }, []);

  const [cityText, setCityText] = useState((initialDraft.cityBreakdown ?? []).join(", "));
  const [galleryText, setGalleryText] = useState(arrToLines(initialDraft.gallery));
  const [highlightsText, setHighlightsText] = useState(arrToLines(initialDraft.highlights));
  const [includesText, setIncludesText] = useState(arrToLines(initialDraft.includes));
  const [excludesText, setExcludesText] = useState(arrToLines(initialDraft.excludes));
  const [termsText, setTermsText] = useState(arrToLines(initialDraft.termsAndConditions));
  const [autoCrop1200, setAutoCrop1200] = useState(true);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadInfo, setUploadInfo] = useState("");
  const [dragDayIdx, setDragDayIdx] = useState<number | null>(null);
  const [dragOverDayIdx, setDragOverDayIdx] = useState<number | null>(null);

  const uploadImageFile = async (file: File, target: "cover" | "gallery") => {
    setUploadError("");
    setUploadInfo("");

    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes((file.type ?? "").toLowerCase())) {
      setUploadError("Please upload a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError("Image must be 5 MB or smaller.");
      return;
    }

    if (target === "cover") setUploadingCover(true);
    else setUploadingGallery(true);

    try {
      let fileToSend = file;
      let dimensionNote = "";

      if (autoCrop1200) {
        const processed = await cropImageTo1200x798(file);
        fileToSend = processed.file;
        dimensionNote =
          processed.original === `${TARGET_COVER_W}×${TARGET_COVER_H}`
            ? `Exact ${TARGET_COVER_W}×${TARGET_COVER_H} px uploaded!`
            : `Auto-fitted from ${processed.original} → ${TARGET_COVER_W}×${TARGET_COVER_H} px!`;
      } else {
        const { width, height } = await loadImageDimensions(file);
        if (width !== TARGET_COVER_W || height !== TARGET_COVER_H) {
          setUploadError(
            `Image is ${width}×${height} px. Required size is ${TARGET_COVER_W}×${TARGET_COVER_H} px (or enable Auto-fit).`
          );
          return;
        }
        dimensionNote = `Verified exact ${TARGET_COVER_W}×${TARGET_COVER_H} px!`;
      }

      const fd = new FormData();
      fd.append("file", fileToSend);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.url) {
        setUploadError(data?.error || "Upload failed. Make sure you are signed in as Admin.");
        return;
      }

      if (target === "cover") {
        setDraft((d) => ({ ...d, coverImage: data.url }));
      } else {
        setGalleryText((prev) => (prev.trim() ? `${prev.trim()}\n${data.url}` : data.url));
      }
      setUploadInfo(dimensionNote);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not process image.");
    } finally {
      if (target === "cover") setUploadingCover(false);
      else setUploadingGallery(false);
    }
  };

  const toggleTheme = (theme: string) => {
    setDraft((d) => ({
      ...d,
      themes: d.themes.includes(theme) ? d.themes.filter((t) => t !== theme) : [...d.themes, theme],
    }));
  };

  const addDay = () => {
    const nextNum = draft.itineraryDays.length + 1;
    setDraft((d) => ({
      ...d,
      itineraryDays: [
        ...d.itineraryDays,
        {
          dayNumber: nextNum,
          dateLabel: `DAY ${String(nextNum).padStart(2, "0")}`,
          city: d.destinationName || "City",
          title: `Day ${nextNum} Experience`,
          summary: "",
          items: [],
        },
      ],
    }));
    setExpandedDay(draft.itineraryDays.length);
  };

  const removeDay = (idx: number) => {
    setDraft((d) => ({
      ...d,
      itineraryDays: d.itineraryDays
        .filter((_, i) => i !== idx)
        .map((day, i) => ({
          ...day,
          dayNumber: i + 1,
          dateLabel: `DAY ${String(i + 1).padStart(2, "0")}`,
        })),
    }));
  };

  const moveDay = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= draft.itineraryDays.length || fromIdx === toIdx) return;
    setDraft((d) => {
      const next = [...d.itineraryDays];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return {
        ...d,
        itineraryDays: next.map((day, i) => ({
          ...day,
          dayNumber: i + 1,
          dateLabel: `DAY ${String(i + 1).padStart(2, "0")}`,
        })),
      };
    });
    if (expandedDay === fromIdx) setExpandedDay(toIdx);
    else if (expandedDay === toIdx) setExpandedDay(fromIdx);
  };

  const moveItem = (dayIdx: number, fromIdx: number, toIdx: number) => {
    setDraft((d) => ({
      ...d,
      itineraryDays: d.itineraryDays.map((day, i) => {
        if (i !== dayIdx) return day;
        if (toIdx < 0 || toIdx >= day.items.length || fromIdx === toIdx) return day;
        const nextItems = [...day.items];
        const [moved] = nextItems.splice(fromIdx, 1);
        nextItems.splice(toIdx, 0, moved);
        return { ...day, items: nextItems };
      }),
    }));
  };

  const updateDay = (idx: number, patch: Partial<ItineraryDay>) => {
    setDraft((d) => ({
      ...d,
      itineraryDays: d.itineraryDays.map((day, i) => (i === idx ? { ...day, ...patch } : day)),
    }));
  };

  const addItem = (dayIdx: number, type: ItineraryItem["type"]) => {
    setDraft((d) => ({
      ...d,
      itineraryDays: d.itineraryDays.map((day, i) =>
        i === dayIdx
          ? {
              ...day,
              items: [...day.items, { type, title: "", subtitle: "", duration: "", description: "", image: "" }],
            }
          : day
      ),
    }));
  };

  const updateItem = (dayIdx: number, itemIdx: number, patch: Partial<ItineraryItem>) => {
    setDraft((d) => ({
      ...d,
      itineraryDays: d.itineraryDays.map((day, i) =>
        i === dayIdx
          ? {
              ...day,
              items: day.items.map((it, j) => (j === itemIdx ? { ...it, ...patch } : it)),
            }
          : day
      ),
    }));
  };

  const removeItem = (dayIdx: number, itemIdx: number) => {
    setDraft((d) => ({
      ...d,
      itineraryDays: d.itineraryDays.map((day, i) =>
        i === dayIdx ? { ...day, items: day.items.filter((_, j) => j !== itemIdx) } : day
      ),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const autoDiscount =
      draft.originalPricePerPerson > draft.basePricePerPerson && draft.originalPricePerPerson > 0
        ? Math.round(((draft.originalPricePerPerson - draft.basePricePerPerson) / draft.originalPricePerPerson) * 100)
        : draft.discountPercent;

    onSave({
      ...draft,
      days: Math.max(1, draft.nights) + 1,
      discountPercent: autoDiscount,
      cityBreakdown: cityText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      gallery: linesToArr(galleryText),
      highlights: linesToArr(highlightsText),
      includes: linesToArr(includesText),
      excludes: linesToArr(excludesText),
      termsAndConditions: linesToArr(termsText),
    });
  };

  const itemIcon = (type: ItineraryItem["type"]) => {
    if (type === "hotel") return faBuilding;
    if (type === "transfer") return faCar;
    if (type === "meal") return faUtensils;
    if (type === "note") return faNoteSticky;
    return faCompass;
  };

  return (
    <form onSubmit={handleSubmit} className="card-vt overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-navy px-6 py-4 text-white">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
            {mode === "edit" ? `Editing: ${draft.slug}` : "New Package"}
          </p>
          <h3 className="text-lg font-extrabold">
            {mode === "edit" ? draft.title || "Edit Holiday Package" : "Create New Holiday Package"}
          </h3>
        </div>
        <button type="button" onClick={onCancel} aria-label="Close editor" className="rounded-full p-1.5 hover:bg-white/10">
          <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-[#eceef4] bg-[#f8f9fc] px-4">
        {[
          { id: "basics", label: "1. Basics, Pricing & Flags" },
          { id: "media", label: "2. Cover & Gallery" },
          { id: "copy", label: "3. Highlights, Includes & Terms" },
          { id: "itinerary", label: `4. Day-by-Day Itinerary (${draft.itineraryDays.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`shrink-0 border-b-2 px-4 py-3 text-xs font-bold transition ${
              tab === t.id ? "border-primary text-primary" : "border-transparent text-muted hover:text-navy"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-6">
        {/* TAB 1: BASICS, PRICING & FLAGS */}
        {tab === "basics" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="ep-title" className="mb-1 block text-xs font-bold text-navy">Package Title *</label>
                <input id="ep-title" required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Dubai Highlights & Desert Safari" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label htmlFor="ep-status" className="mb-1 block text-xs font-bold text-navy">Status</label>
                <select id="ep-status" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as FullPackageDraft["status"] })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2 text-sm">
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label htmlFor="ep-dest" className="mb-1 block text-xs font-bold text-navy">Destination *</label>
                <input id="ep-dest" required value={draft.destinationName} onChange={(e) => setDraft({ ...draft, destinationName: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="ep-cities" className="mb-1 block text-xs font-bold text-navy">Cities (comma-separated)</label>
                <input id="ep-cities" value={cityText} onChange={(e) => setCityText(e.target.value)} placeholder="Krabi, Phuket" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="ep-route" className="mb-1 block text-xs font-bold text-navy">Route Summary</label>
                <input id="ep-route" value={draft.routeSummary} onChange={(e) => setDraft({ ...draft, routeSummary: e.target.value })} placeholder="e.g. 2 Nights Krabi, 3 Nights Phuket" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="ep-nights" className="mb-1 block text-xs font-bold text-navy">Duration (Nights) *</label>
                <input id="ep-nights" type="number" min={1} required value={draft.nights} onChange={(e) => { const n = Math.max(1, Math.round(Number(e.target.value) || 1)); setDraft({ ...draft, nights: n, days: n + 1 }); }} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="ep-price" className="mb-1 block text-xs font-bold text-navy">Price / Person (INR) *</label>
                <input id="ep-price" type="number" min={0} required value={draft.basePricePerPerson} onChange={(e) => setDraft({ ...draft, basePricePerPerson: Math.max(0, Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="ep-orig" className="mb-1 block text-xs font-bold text-navy">Original Price (INR)</label>
                <input id="ep-orig" type="number" min={0} value={draft.originalPricePerPerson} onChange={(e) => setDraft({ ...draft, originalPricePerPerson: Math.max(0, Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="ep-tax" className="mb-1 block text-xs font-bold text-navy">Tax (%)</label>
                <input id="ep-tax" type="number" min={0} max={50} step={1} value={draft.taxPercent} onChange={(e) => setDraft({ ...draft, taxPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="ep-stars" className="mb-1 block text-xs font-bold text-navy">Hotel Stars</label>
                <select id="ep-stars" value={draft.hotelStarCategory} onChange={(e) => setDraft({ ...draft, hotelStarCategory: Number(e.target.value) || 4 })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2 text-sm">
                  <option value={3}>3 Star</option>
                  <option value={4}>4 Star</option>
                  <option value={5}>5 Star</option>
                </select>
              </div>
              <div>
                <label htmlFor="ep-type" className="mb-1 block text-xs font-bold text-navy">Package Type</label>
                <select id="ep-type" value={draft.packageType} onChange={(e) => setDraft({ ...draft, packageType: e.target.value as "customizable" | "group" })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2 text-sm">
                  <option value="customizable">Customizable</option>
                  <option value="group">Group Tour</option>
                </select>
              </div>
            </div>

            {/* Summary */}
            <div>
              <label htmlFor="ep-summary" className="mb-1 block text-xs font-bold text-navy">Package Summary</label>
              <textarea id="ep-summary" rows={3} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
            </div>

            {/* Summary Counts */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#f8f9fc] p-4 sm:grid-cols-4">
              {(["hotels", "transfers", "meals", "activities"] as const).map((k) => (
                <div key={k}>
                  <label htmlFor={`ep-cnt-${k}`} className="mb-1 block text-[11px] font-bold capitalize text-navy">{k} Count</label>
                  <input id={`ep-cnt-${k}`} type="number" min={0} value={draft.counts[k]} onChange={(e) => setDraft({ ...draft, counts: { ...draft.counts, [k]: Math.max(0, Number(e.target.value) || 0) } })} className="w-full rounded-lg border border-[#e3e6ee] bg-white px-3 py-1.5 text-sm" />
                </div>
              ))}
            </div>

            {/* Themes */}
            <div>
              <p className="mb-2 text-xs font-bold text-navy">Themes</p>
              <div className="flex flex-wrap gap-2">
                {ALL_THEMES.map((th) => {
                  const active = draft.themes.includes(th);
                  return (
                    <button key={th} type="button" onClick={() => toggleTheme(th)} className={`rounded-full border px-3.5 py-1.5 text-xs font-bold capitalize transition ${active ? "border-primary bg-primary text-white" : "border-[#e3e6ee] bg-white text-navy"}`}>
                      {th}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-4 rounded-2xl border border-[#eceef4] p-4 text-xs font-bold text-navy">
              {[
                { key: "isBestseller", label: "Bestseller" },
                { key: "freeCancellation", label: "Free Cancellation" },
                { key: "isPremium", label: "Premium" },
                { key: "isOffer", label: "Best Offer" },
                { key: "isPopular", label: "Popular" },
                { key: "isSpecial", label: "Special" },
              ].map((fl) => (
                <label key={fl.key} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(draft[fl.key as keyof FullPackageDraft])}
                    onChange={(e) => setDraft({ ...draft, [fl.key]: e.target.checked })}
                    className="h-4 w-4 accent-[#eb662b]"
                  />
                  {fl.label}
                </label>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: COVER & GALLERY */}
        {tab === "media" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
              <div className="space-y-3 md:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="ep-cover-file" className="text-xs font-bold text-navy">
                    Upload Cover Image{" "}
                    <span className="ml-1 rounded-full bg-peach px-2 py-0.5 text-[10px] font-bold text-primary">
                      1200×798 px
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-gray-600">
                    <input
                      type="checkbox"
                      checked={autoCrop1200}
                      onChange={(e) => setAutoCrop1200(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#eb662b]"
                    />
                    Auto-fit to 1200×798
                  </label>
                </div>

                {/* Upload Dropzone */}
                <label
                  htmlFor="ep-cover-file"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d8dceb] bg-[#f8f9fc] px-4 py-6 text-center transition hover:border-primary hover:bg-peach/25"
                >
                  <FontAwesomeIcon
                    icon={uploadingCover ? faSpinner : faCloudArrowUp}
                    className={`h-7 w-7 text-primary ${uploadingCover ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-xs font-bold text-navy">
                    {uploadingCover ? "Processing & uploading..." : "Click to upload cover image"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Required ratio: <strong>1200×798 px</strong> • JPG, PNG, WebP • Max 5 MB
                  </p>
                  <input
                    id="ep-cover-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadImageFile(file, "cover");
                      e.target.value = "";
                    }}
                  />
                </label>

                {uploadError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {uploadError}
                  </p>
                )}
                {uploadInfo && (
                  <p className="flex items-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
                    <FontAwesomeIcon icon={faCircleCheck} className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploadInfo}
                  </p>
                )}

                <div>
                  <label htmlFor="ep-cover" className="mb-1 block text-xs font-bold text-navy">Or paste Cover Image URL</label>
                  <input id="ep-cover" value={draft.coverImage} onChange={(e) => setDraft({ ...draft, coverImage: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
                </div>

                <p className="text-[11px] font-bold text-muted">Quick pick from Figma assets:</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_IMAGES.map((img) => (
                    <button key={img} type="button" onClick={() => setDraft({ ...draft, coverImage: img })} className={`overflow-hidden rounded-lg border-2 ${draft.coverImage === img ? "border-primary" : "border-transparent"}`}>
                      <img src={img} alt="" className="h-12 w-16 object-cover" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="md:col-span-5">
                <p className="mb-1 text-xs font-bold text-navy">Live Cover Preview (1200×798 aspect)</p>
                <div className="overflow-hidden rounded-2xl border bg-[#f8f9fc]" style={{ aspectRatio: "1200 / 798" }}>
                  <img src={draft.coverImage || "/images/figma/extra_6.jpeg"} alt="Cover preview" className="h-full w-full object-cover" />
                </div>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="ep-gallery" className="text-xs font-bold text-navy">
                  Gallery Image URLs (one per line)
                </label>
                <label
                  htmlFor="ep-gallery-file"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary/40 bg-peach/60 px-3 py-1 text-[11px] font-bold text-primary transition hover:bg-primary hover:text-white"
                >
                  <FontAwesomeIcon
                    icon={uploadingGallery ? faSpinner : faCloudArrowUp}
                    className={`h-3 w-3 ${uploadingGallery ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {uploadingGallery ? "Uploading..." : "Upload Gallery Photo"}
                  <input
                    id="ep-gallery-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadImageFile(file, "gallery");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <textarea id="ep-gallery" rows={5} value={galleryText} onChange={(e) => setGalleryText(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 font-mono text-xs" />

              {/* Live Gallery Thumbnails Preview */}
              {(() => {
                const items = galleryText
                  .split(/\r?\n/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                if (items.length === 0) return null;
                return (
                  <div className="mt-3">
                    <p className="mb-2 text-[11px] font-bold text-muted">
                      Gallery Thumbnails ({items.length})
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {items.map((url, idx) => {
                        const isCover = draft.coverImage === url;
                        return (
                          <div
                            key={`${url}-${idx}`}
                            className={`group relative overflow-hidden rounded-xl border bg-[#f8f9fc] ${
                              isCover ? "border-primary ring-2 ring-primary/25" : "border-[#e3e6ee]"
                            }`}
                          >
                            <div className="relative" style={{ aspectRatio: "1200 / 798" }}>
                              <img
                                src={url}
                                alt={`Gallery image ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute left-1.5 top-1.5 rounded-md bg-navy/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                #{idx + 1}
                              </span>
                              <button
                                type="button"
                                aria-label={`Remove gallery image ${idx + 1}`}
                                onClick={() => {
                                  const next = items.filter((_, i) => i !== idx);
                                  setGalleryText(next.join("\n"));
                                }}
                                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600/90 text-white opacity-90 shadow transition hover:bg-red-700 sm:opacity-0 sm:group-hover:opacity-100"
                              >
                                <FontAwesomeIcon icon={faTrash} className="h-2.5 w-2.5" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                              <span className="truncate font-mono text-[9px] text-muted">
                                {url.split("/").pop() || url}
                              </span>
                              <button
                                type="button"
                                onClick={() => setDraft({ ...draft, coverImage: url })}
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold transition ${
                                  isCover
                                    ? "bg-primary text-white"
                                    : "bg-peach text-primary hover:bg-primary hover:text-white"
                                }`}
                              >
                                {isCover ? "Cover" : "Set Cover"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* TAB 3: HIGHLIGHTS, INCLUDES, EXCLUDES & TERMS */}
        {tab === "copy" && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="ep-hl" className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold text-navy">
                <span>Highlights (one per line)</span>
                <span className="rounded-full bg-peach px-2 py-0.5 text-[10px] font-bold text-primary">
                  Trip Overview
                </span>
              </label>
              <textarea id="ep-hl" rows={5} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs" />
              <p className="mt-1 text-[10px] text-muted">
                Displayed in the <strong>Trip Overview</strong> tab and on package listing cards.
              </p>
            </div>
            <div>
              <label htmlFor="ep-inc" className="mb-1 block text-xs font-bold text-navy">Includes (one per line)</label>
              <textarea id="ep-inc" rows={5} value={includesText} onChange={(e) => setIncludesText(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="ep-exc" className="mb-1 block text-xs font-bold text-navy">Excludes (one per line)</label>
              <textarea id="ep-exc" rows={5} value={excludesText} onChange={(e) => setExcludesText(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="ep-terms" className="mb-1 block text-xs font-bold text-navy">Terms &amp; Conditions (one per line)</label>
              <textarea id="ep-terms" rows={5} value={termsText} onChange={(e) => setTermsText(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-xs" />
            </div>
          </div>
        )}

        {/* TAB 4: DAY-BY-DAY ITINERARY BUILDER */}
        {tab === "itinerary" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted">
                Drag <FontAwesomeIcon icon={faGripVertical} className="mx-0.5 h-3 w-3" aria-hidden="true" /> or use ↑ ↓ arrows to rearrange days &amp; activities. Days auto-renumber.
              </p>
              <button type="button" onClick={addDay} className="btn-primary px-4 py-1.5 text-xs">
                <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" /> Add Day
              </button>
            </div>

            {draft.itineraryDays.map((day, dIdx) => {
              const isOpen = expandedDay === dIdx;
              const isDropTarget = dragOverDayIdx === dIdx && dragDayIdx !== dIdx;
              return (
                <div
                  key={dIdx}
                  draggable
                  onDragStart={(e) => {
                    setDragDayIdx(dIdx);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(dIdx));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverDayIdx !== dIdx) setDragOverDayIdx(dIdx);
                  }}
                  onDragLeave={() => {
                    if (dragOverDayIdx === dIdx) setDragOverDayIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const raw = e.dataTransfer.getData("text/plain");
                    const from = dragDayIdx !== null ? dragDayIdx : Number(raw);
                    if (Number.isFinite(from)) moveDay(from, dIdx);
                    setDragDayIdx(null);
                    setDragOverDayIdx(null);
                  }}
                  onDragEnd={() => {
                    setDragDayIdx(null);
                    setDragOverDayIdx(null);
                  }}
                  className={`overflow-hidden rounded-2xl border transition ${
                    isDropTarget ? "border-primary ring-2 ring-primary/30" : "border-[#e3e6ee]"
                  }`}
                >
                  <div className="flex items-center gap-2 bg-lavender/60 px-3.5 py-3">
                    <span
                      title="Drag to reorder day"
                      className="cursor-grab text-muted hover:text-navy active:cursor-grabbing"
                    >
                      <FontAwesomeIcon icon={faGripVertical} className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <button type="button" onClick={() => setExpandedDay(isOpen ? -1 : dIdx)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                      <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-white">
                        Day {day.dayNumber}
                      </span>
                      <span className="truncate text-xs font-bold text-navy">{day.title || "Untitled Day"}</span>
                      <span className="hidden truncate text-[11px] text-muted sm:inline">• {day.city}</span>
                      <FontAwesomeIcon icon={isOpen ? faChevronUp : faChevronDown} className="ml-auto h-3.5 w-3.5 shrink-0 text-navy" aria-hidden="true" />
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={dIdx === 0}
                        onClick={() => moveDay(dIdx, dIdx - 1)}
                        aria-label={`Move day ${day.dayNumber} up`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e3e6ee] bg-white text-navy hover:bg-peach disabled:opacity-30"
                      >
                        <FontAwesomeIcon icon={faArrowUp} className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={dIdx === draft.itineraryDays.length - 1}
                        onClick={() => moveDay(dIdx, dIdx + 1)}
                        aria-label={`Move day ${day.dayNumber} down`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e3e6ee] bg-white text-navy hover:bg-peach disabled:opacity-30"
                      >
                        <FontAwesomeIcon icon={faArrowDown} className="h-2.5 w-2.5" aria-hidden="true" />
                      </button>
                    </div>
                    <button type="button" onClick={() => removeDay(dIdx)} aria-label={`Remove day ${day.dayNumber}`} className="ml-1 text-red-500 hover:text-red-700">
                      <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {isOpen && (
                    <div className="space-y-4 p-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-muted">City</label>
                          <input value={day.city} onChange={(e) => updateDay(dIdx, { city: e.target.value })} placeholder="City" className="w-full rounded-lg border border-[#e3e6ee] px-3 py-1.5 text-xs outline-none focus:border-primary" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-muted">Day Title</label>
                          <input value={day.title} onChange={(e) => updateDay(dIdx, { title: e.target.value })} placeholder="Day Title" className="w-full rounded-lg border border-[#e3e6ee] px-3 py-1.5 text-xs outline-none focus:border-primary" />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-muted">Day Summary</label>
                          <textarea rows={2} value={day.summary ?? ""} onChange={(e) => updateDay(dIdx, { summary: e.target.value })} placeholder="Brief overview for this day..." className="w-full rounded-lg border border-[#e3e6ee] px-3 py-1.5 text-xs outline-none focus:border-primary" />
                        </div>
                      </div>

                      <div className="space-y-3">
                        {day.items.map((item, iIdx) => (
                          <div key={iIdx} className="space-y-3 rounded-xl border border-[#eceef4] bg-[#f8f9fc] p-3.5">
                            <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-12">
                              <div className="sm:col-span-2">
                                <label className="mb-1 block text-[10px] font-bold uppercase text-muted">Type</label>
                                <div className="flex items-center gap-1.5">
                                  <FontAwesomeIcon icon={itemIcon(item.type)} className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                                  <select value={item.type} onChange={(e) => updateItem(dIdx, iIdx, { type: e.target.value as ItineraryItem["type"] })} className="w-full rounded-lg border border-[#e3e6ee] bg-white px-2 py-1.5 text-[11px]">
                                    <option value="hotel">Hotel</option>
                                    <option value="transfer">Transfer</option>
                                    <option value="activity">Activity</option>
                                    <option value="meal">Meal</option>
                                    <option value="note">Note</option>
                                  </select>
                                </div>
                              </div>
                              <div className="sm:col-span-3">
                                <label className="mb-1 block text-[10px] font-bold uppercase text-muted">Title</label>
                                <input value={item.title} onChange={(e) => updateItem(dIdx, iIdx, { title: e.target.value })} placeholder="e.g. 4 Islands Sunset Tour" className="w-full rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-primary" />
                              </div>
                              <div className="sm:col-span-3">
                                <label className="mb-1 block text-[10px] font-bold uppercase text-muted">Subtitle</label>
                                <input value={item.subtitle ?? ""} onChange={(e) => updateItem(dIdx, iIdx, { subtitle: e.target.value })} placeholder="e.g. Snorkeling & Beach BBQ" className="w-full rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-primary" />
                              </div>
                              <div className="sm:col-span-2">
                                <label className="mb-1 block text-[10px] font-bold uppercase text-muted">Duration</label>
                                <input value={item.duration ?? ""} onChange={(e) => updateItem(dIdx, iIdx, { duration: e.target.value })} placeholder="e.g. 6 Hours" className="w-full rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-primary" />
                              </div>
                              <div className="flex items-center justify-end gap-1.5 pb-1 sm:col-span-2">
                                <button
                                  type="button"
                                  disabled={iIdx === 0}
                                  onClick={() => moveItem(dIdx, iIdx, iIdx - 1)}
                                  aria-label={`Move item ${iIdx + 1} up`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e3e6ee] bg-white text-navy hover:bg-peach disabled:opacity-30"
                                >
                                  <FontAwesomeIcon icon={faArrowUp} className="h-2.5 w-2.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={iIdx === day.items.length - 1}
                                  onClick={() => moveItem(dIdx, iIdx, iIdx + 1)}
                                  aria-label={`Move item ${iIdx + 1} down`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e3e6ee] bg-white text-navy hover:bg-peach disabled:opacity-30"
                                >
                                  <FontAwesomeIcon icon={faArrowDown} className="h-2.5 w-2.5" aria-hidden="true" />
                                </button>
                                <button type="button" onClick={() => removeItem(dIdx, iIdx)} aria-label="Remove item" className="ml-1 text-red-500 hover:text-red-700">
                                  <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {/* Description & Image (mirrors live Package Detail card) */}
                            <div className="grid grid-cols-1 gap-3 border-t border-[#e8ebf2] pt-3 lg:grid-cols-12">
                              <div className="lg:col-span-5">
                                <label className="mb-1 block text-[10px] font-bold uppercase text-muted">Description</label>
                                <textarea
                                  rows={2}
                                  value={item.description ?? ""}
                                  onChange={(e) => updateItem(dIdx, iIdx, { description: e.target.value })}
                                  placeholder="Explore crystal-clear waters and glowing golden-hour horizons."
                                  className="w-full rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                                />
                              </div>
                              <div className="lg:col-span-7">
                                <ImageUploadField
                                  label="Activity / Item Photo"
                                  value={item.image ?? ""}
                                  onChange={(url) => updateItem(dIdx, iIdx, { image: url })}
                                  folder="packages"
                                  placeholder="/images/figma/raw_19.png"
                                  fallbackSrc="/images/figma/raw_19.png"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(["hotel", "transfer", "activity", "meal", "note"] as const).map((t) => (
                          <button key={t} type="button" onClick={() => addItem(dIdx, t)} className="rounded-full border border-[#e3e6ee] bg-white px-3 py-1 text-[11px] font-semibold capitalize text-navy hover:border-primary hover:text-primary">
                            + {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-[#f8f9fc] px-6 py-4">
        <button type="button" onClick={onCancel} className="btn-outline text-xs">Cancel</button>
        <button type="submit" disabled={saving} className="btn-primary text-xs">
          <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
          {saving ? "Saving..." : mode === "edit" ? "Update Package in Atlas" : "Create Package in Atlas"}
        </button>
      </div>
    </form>
  );
}
