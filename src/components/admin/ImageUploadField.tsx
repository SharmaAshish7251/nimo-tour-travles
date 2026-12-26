"use client";

import { useId, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCloudArrowUp, faSpinner, faXmark } from "@fortawesome/free-solid-svg-icons";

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

async function fitTo1200x798(file: File): Promise<{ file: File; original: string }> {
  const img = await loadImage(file);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const original = `${w}×${h}`;

  if (w === TARGET_W && h === TARGET_H) {
    return { file, original };
  }

  const canvas = document.createElement("canvas");
  canvas.width = TARGET_W;
  canvas.height = TARGET_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { file, original };

  const targetRatio = TARGET_W / TARGET_H;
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

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, TARGET_W, TARGET_H);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.88)
  );
  if (!blob) return { file, original };

  const base = (file.name || "image").replace(/\.[^/.]+$/, "");
  return {
    file: new File([blob], `${base}-1200x798.jpg`, { type: "image/jpeg" }),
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
  className = "",
  showToast,
}: Props) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [autoFit, setAutoFit] = useState(true);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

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
        const fitted = await fitTo1200x798(file);
        fileToSend = fitted.file;
        note =
          fitted.original === `${TARGET_W}×${TARGET_H}`
            ? `Uploaded (${TARGET_W}×${TARGET_H} px)`
            : `Auto-fitted ${fitted.original} → ${TARGET_W}×${TARGET_H} px`;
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
          Auto-fit 1200×798
        </label>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {/* Live Thumbnail */}
        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-[#e3e6ee] bg-[#f8f9fc]">
          <img
            src={value || fallbackSrc}
            alt={label}
            className="h-full w-full object-cover"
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
        <p className="text-[10px] text-muted">JPG, PNG, or WebP • Max 5 MB</p>
      )}
    </div>
  );
}
