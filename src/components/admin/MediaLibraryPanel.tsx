"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCopy,
  faTrash,
  faCloudArrowUp,
  faMagnifyingGlass,
  faRotate,
  faImages,
  faTriangleExclamation,
  faCheck,
} from "@fortawesome/free-solid-svg-icons";
import { TravelLoader } from "@/components/TravelLoader";

interface MediaItem {
  url: string;
  name: string;
  folder: string;
  sizeBytes: number;
  usageCount?: number;
  deletable?: boolean;
}

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
  onRequestDelete: (opts: { title: string; label: string; onConfirm: () => Promise<void> }) => void;
}

const FOLDERS = ["all", "packages", "catalog", "destinations", "blogs", "library"] as const;

function formatBytes(bytes: number): string {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibraryPanel({ showToast, onRequestDelete }: Props) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [folder, setFolder] = useState<string>("all");
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [uploadFolder, setUploadFolder] = useState<"packages" | "catalog" | "destinations" | "blogs">("packages");
  const [uploading, setUploading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/media", { cache: "no-store" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d?.error || "Could not load media library.");
        return;
      }
      const d = await res.json();
      setItems(Array.isArray(d?.items) ? d.items : []);
    } catch {
      setError("Network error loading media library.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (folder !== "all" && item.folder !== folder) return false;
      if (unusedOnly && (Number(item.usageCount) || 0) > 0) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.url.toLowerCase().includes(q);
    });
  }, [items, folder, unusedOnly, search]);

  const totalSize = useMemo(
    () => items.reduce((s, it) => s + (Number(it.sizeBytes) || 0), 0),
    [items]
  );

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", uploadFolder);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Upload failed", "error");
        return;
      }
      showToast(`Uploaded to /uploads/${uploadFolder}`);
      await load();
    } catch {
      showToast("Network error during upload", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      showToast("Image URL copied!");
      setTimeout(() => setCopiedUrl((cur) => (cur === url ? null : cur)), 1800);
    } catch {
      showToast("Could not copy URL", "error");
    }
  };

  const handleDelete = (item: MediaItem) => {
    onRequestDelete({
      title: "Delete Media File?",
      label: `${item.folder}/${item.name}${
        (item.usageCount ?? 0) > 0 ? ` (currently referenced ${item.usageCount} time(s))` : ""
      }`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/media?url=${encodeURIComponent(item.url)}`, {
          method: "DELETE",
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(d?.error || "Failed to delete file", "error");
          return;
        }
        showToast("File deleted from disk");
        await load();
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Media Library</h1>
          <p className="text-xs text-muted">
            {items.length} assets ({formatBytes(totalSize)}) · Track usage &amp; remove unused uploads safely
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value as typeof uploadFolder)}
            aria-label="Target upload folder"
            className="min-h-[38px] rounded-xl border border-[#e3e6ee] bg-white px-3 text-xs font-semibold text-navy outline-none focus:border-primary"
          >
            <option value="packages">Folder: packages</option>
            <option value="catalog">Folder: catalog</option>
            <option value="destinations">Folder: destinations</option>
            <option value="blogs">Folder: blogs</option>
          </select>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary min-h-[38px] text-xs disabled:opacity-60"
          >
            <FontAwesomeIcon icon={faCloudArrowUp} className="h-3.5 w-3.5" aria-hidden="true" />
            {uploading ? "Uploading..." : "Upload Image"}
          </button>
          <button
            type="button"
            onClick={load}
            className="btn-outline min-h-[38px] px-3 text-xs"
            aria-label="Refresh media library"
          >
            <FontAwesomeIcon icon={faRotate} className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card-vt flex flex-col gap-3 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FOLDERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolder(f)}
              className={`min-h-[34px] rounded-full px-3.5 text-xs font-bold capitalize transition ${
                folder === f ? "bg-navy text-white" : "bg-[#f3f5fa] text-navy hover:bg-[#e7eaf3]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e3e6ee] px-3 py-1.5 text-xs font-semibold text-navy">
            <input
              type="checkbox"
              checked={unusedOnly}
              onChange={(e) => setUnusedOnly(e.target.checked)}
              className="accent-primary"
            />
            Unused only
          </label>
          <div className="relative">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search filename..."
              aria-label="Search media files"
              className="w-full rounded-xl border border-[#e3e6ee] py-2 pl-8 pr-3 text-xs outline-none focus:border-primary sm:w-48"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card-vt p-6">
          <TravelLoader compact label="Scanning media library..." />
        </div>
      ) : error ? (
        <div className="card-vt flex flex-wrap items-center justify-between gap-2 bg-red-50 p-4 text-xs text-red-700">
          <span className="flex items-center gap-2">
            <FontAwesomeIcon icon={faTriangleExclamation} className="h-4 w-4" aria-hidden="true" />
            {error}
          </span>
          <button type="button" onClick={load} className="rounded-full bg-white px-3 py-1.5 font-bold text-red-700">
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-vt flex flex-col items-center gap-2 p-10 text-center text-xs text-muted">
          <FontAwesomeIcon icon={faImages} className="h-8 w-8 text-gray-300" aria-hidden="true" />
          <p className="font-semibold text-navy">No media files match your filters</p>
          <p>Upload a new JPG, PNG, or WebP image or clear your search filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const used = Number(item.usageCount) || 0;
            return (
              <div key={item.url} className="card-vt overflow-hidden">
                <div className="relative h-36 w-full bg-[#f3f5fa]">
                  <img
                    src={item.url || "/images/figma/raw_20.png"}
                    alt={item.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-navy/85 px-2.5 py-0.5 text-[10px] font-bold capitalize text-white">
                    {item.folder}
                  </span>
                  <span
                    className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      used > 0 ? "bg-green-600 text-white" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {used > 0 ? `Used (${used})` : "Unused"}
                  </span>
                </div>

                <div className="space-y-2 p-3">
                  <p className="truncate text-xs font-bold text-navy" title={item.name}>
                    {item.name}
                  </p>
                  <p className="text-[11px] text-muted">{formatBytes(item.sizeBytes)}</p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.url)}
                      className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#e3e6ee] px-2.5 text-[11px] font-bold text-navy hover:bg-[#f8f9fc]"
                    >
                      <FontAwesomeIcon
                        icon={copiedUrl === item.url ? faCheck : faCopy}
                        className={`h-3 w-3 ${copiedUrl === item.url ? "text-green-600" : ""}`}
                        aria-hidden="true"
                      />
                      {copiedUrl === item.url ? "Copied" : "Copy URL"}
                    </button>
                    {item.deletable && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete ${item.name}`}
                        className="inline-flex min-h-[34px] w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
