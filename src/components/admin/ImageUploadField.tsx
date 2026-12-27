"use client";

import { useId, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCloudArrowUp, faSpinner, faXmark, faImages } from "@fortawesome/free-solid-svg-icons";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const TARGET_W = 1200;
const TARGET_H = 798;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode image file"));
    };
    img.src = objectUrl;
  });
}

async function fitImage(
  file: File,
  targetW: number,
  targetH: number,
  fitMode: "cover" | "contain"
): Promise<{ file: File; original: string }> {
  const img = await loadImage(file);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const original = `${w}×${h}`;

  if (w === targetW && h === targetH) {
    return { file, original };
  }

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { file, original };

  if (fitMode === "contain") {
    // Preserve full logo & transparency without cropping edges
    ctx.clearRect(0, 0, targetW, targetH);
    const scale = Math.min(targetW / Math.max(1, w), targetH / Math.max(1, h));
    const dw = Math.round(w * scale);
    const dh = Math.round(h * scale);
    const dx = Math.round((targetW - dw) / 2);
    const dy = Math.round((targetH - dh) / 2);
    ctx.drawImage(img, 0, 0, w, h, dx, dy, dw, dh);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png")
    );
    if (!blob) return { file, original };
    const base = (file.name || "logo").replace(/\.[^/.]+$/, "");
    return {
      file: new File([blob], `${base}-${targetW}x${targetH}.png`, { type: "image/png" }),
      original,
    };
  }

  const targetRatio = targetW / targetH;
  const srcRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = w;
  let sh = h;

  if (srcRatio > targetRatio) {
    sw = Math.round(h * targetRatio);
    sx = Math.round((w - sw) / 2);
  } else {
    sh = Math.round(w / targetRatio);
    sy = Math.round((h - sh) / 2);
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.88)
  );
  if (!blob) return { file, original };

  const base = (file.name || "image").replace(/\.[^/.]+$/, "");
  return {
    file: new File([blob], `${base}-${targetW}x${targetH}.jpg`, { type: "image/jpeg" }),
    original,
  };
}

interface Props {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  folder?: "packages" | "catalog" | "destinations" | "blogs";
  placeholder?: string;
  fallbackSrc?: string;
  targetWidth?: number;
  targetHeight?: number;
  fitMode?: "cover" | "contain";
  defaultAutoFit?: boolean;
  className?: string;
  showToast?: (msg: string, type?: "success" | "error") => void;
}

export function ImageUploadField({
  label = "Image",
  value,
  onChange,
  folder = "catalog",
  placeholder = "/images/figma/raw_15.png",
  fallbackSrc = "/images/figma/raw_15.png",
  targetWidth = 1200,
  targetHeight = 798,
  fitMode = "cover",
  defaultAutoFit = true,
  className = "",
  showToast,
}: Props) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [autoFit, setAutoFit] = useState(defaultAutoFit);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryItems, setLibraryItems] = useState<{ url: string; name: string; folder: string }[]>([]);

  const openMediaLibrary = async () => {
    setLibraryOpen(true);
    setLibraryLoading(true);
    try {
      const res = await fetch("/api/admin/media", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setLibraryItems(Array.isArray(d?.items) ? d.items : []);
      }
    } catch {
      showToast?.("Could not load media library", "error");
    } finally {
      setLibraryLoading(false);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setErr("");
    setInfo("");

    if (!ALLOWED_MIME.has(file.type?.toLowerCase() ?? "")) {
      const msg = "Please upload a JPG, PNG, or WebP image.";
      setErr(msg);
      showToast?.(msg, "error");
      return;
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      const msg = "Image must be smaller than 5 MB.";
      setErr(msg);
      showToast?.(msg, "error");
      return;
    }

    setUploading(true);
    try {
      let fileToSend = file;
      let note = "Image uploaded!";
      if (autoFit) {
        const fitted = await fitImage(file, targetWidth, targetHeight, fitMode);
        fileToSend = fitted.file;
        note =
          fitted.original === `${targetWidth}×${targetHeight}`
            ? `Uploaded (${targetWidth}×${targetHeight} px)`
            : `Auto-fitted ${fitted.original} → ${targetWidth}×${targetHeight} px`;
      }

      const fd = new FormData();
      fd.append("file", fileToSend);
      fd.append("folder", folder);

      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        const msg = data?.error || "Upload failed. Ensure you are signed in as Admin.";
        setErr(msg);
        showToast?.(msg, "error");
        return;
      }

      onChange(String(data.url));
      setInfo(note);
      showToast?.(note);
    } catch {
      const msg = "Network error while uploading image.";
      setErr(msg);
      showToast?.(msg, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`space-y-1.5 text-xs ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${inputId}-url`} className="font-bold text-navy">
          {label}{" "}
          <span className="ml-1 rounded-full bg-peach px-2 py-0.5 text-[10px] font-bold text-primary">
            Upload or URL
          </span>
        </label>
        <label className="flex cursor-pointer items-center gap-1.5 text-[10px] font-semibold text-gray-600">
          <input
            type="checkbox"
            checked={autoFit}
            onChange={(e) => setAutoFit(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#eb662b]"
          />
          Auto-fit {targetWidth}×{targetHeight}
        </label>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {/* Live Thumbnail */}
        <div
          className={`shrink-0 overflow-hidden rounded-lg border border-[#e3e6ee] ${
            fitMode === "contain"
              ? "flex h-12 w-28 items-center justify-center bg-[#f3f5fa] p-1"
              : "h-12 w-16 bg-[#f8f9fc]"
          }`}
        >
          <img
            src={value || fallbackSrc}
            alt={label}
            className={fitMode === "contain" ? "max-h-full max-w-full object-contain" : "h-full w-full object-cover"}
          />
        </div>

        {/* URL Input */}
        <div className="relative min-w-0 flex-1">
          <input
            id={`${inputId}-url`}
            type="text"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setErr("");
              setInfo("");
            }}
            placeholder={placeholder}
            className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] bg-white px-3 pr-8 text-xs outline-none focus:border-primary"
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setErr("");
                setInfo("");
              }}
              aria-label="Clear image URL"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
            >
              <FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Media Library Button */}
        <button
          type="button"
          onClick={openMediaLibrary}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2 text-xs font-bold text-navy transition hover:bg-[#f3f5fa]"
        >
          <FontAwesomeIcon icon={faImages} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Library
        </button>

        {/* Upload Button */}
        <label
          htmlFor={`${inputId}-file`}
          className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-peach px-4 py-2 text-xs font-bold text-primary transition hover:bg-primary hover:text-white ${
            uploading ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <FontAwesomeIcon
            icon={uploading ? faSpinner : faCloudArrowUp}
            className={`h-3.5 w-3.5 ${uploading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {uploading ? "Uploading..." : "Upload File"}
          <input
            id={`${inputId}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              handleFile(f);
            }}
          />
        </label>
      </div>

      {err && <p className="text-[11px] font-semibold text-red-600">{err}</p>}
      {!err && info && <p className="text-[11px] font-semibold text-green-700">{info}</p>}
      {!err && !info && (
        <p className="text-[10px] text-muted">
          Recommended: <strong>{targetWidth}×{targetHeight} px</strong> • JPG, PNG, or WebP • Max 5 MB
        </p>
      )}

      {/* Media Library Picker Modal */}
      {libraryOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
          onClick={() => setLibraryOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b bg-navy px-5 py-4 text-white">
              <div>
                <h3 className="text-sm font-bold">Media Library</h3>
                <p className="text-[11px] text-white/70">Pick any uploaded or built-in NIMO-Travels image</p>
              </div>
              <button
                type="button"
                onClick={() => setLibraryOpen(false)}
                aria-label="Close media library"
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {libraryLoading ? (
                <p className="py-10 text-center text-xs text-muted">Loading media files...</p>
              ) : libraryItems.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted">No images found yet. Upload one first!</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {libraryItems.map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => {
                        onChange(item.url);
                        setInfo(`Selected from ${item.folder}`);
                        setErr("");
                        setLibraryOpen(false);
                      }}
                      className={`group overflow-hidden rounded-xl border text-left transition hover:border-primary hover:ring-2 hover:ring-primary/30 ${
                        value === item.url ? "border-primary ring-2 ring-primary/30" : "border-[#e3e6ee]"
                      }`}
                    >
                      <div className="h-24 bg-[#f3f5fa]">
                        <img src={item.url} alt={item.name} className="h-full w-full object-cover transition group-hover:scale-105" />
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[10px] font-bold text-navy">{item.name}</p>
                        <p className="text-[9px] uppercase text-muted">{item.folder}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
