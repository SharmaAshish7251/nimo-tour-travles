"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlane, faCloud, faLocationDot } from "@fortawesome/free-solid-svg-icons";

interface Props {
  label?: string;
  sublabel?: string;
  compact?: boolean;
  fullPage?: boolean;
}

export function TravelLoader({
  label = "Preparing your journey...",
  sublabel,
  compact = false,
  fullPage = false,
}: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center ${
        fullPage
          ? "min-h-[65vh] px-4 py-16"
          : compact
          ? "px-4 py-6"
          : "px-6 py-12"
      }`}
    >
      {/* Flight Path Stage */}
      <div
        className={`relative w-full overflow-hidden rounded-full bg-gradient-to-r from-peach/70 via-lavender/80 to-peach/70 ${
          compact ? "h-12 max-w-[220px]" : "h-16 max-w-[300px]"
        }`}
      >
        {/* Drifting Clouds */}
        <FontAwesomeIcon
          icon={faCloud}
          aria-hidden="true"
          className={`nimo-cloud-a pointer-events-none absolute left-10 top-2 text-white ${
            compact ? "h-3.5 w-3.5" : "h-5 w-5"
          }`}
        />
        <FontAwesomeIcon
          icon={faCloud}
          aria-hidden="true"
          className={`nimo-cloud-b pointer-events-none absolute bottom-2 right-12 text-white ${
            compact ? "h-3 w-3" : "h-4 w-4"
          }`}
        />

        {/* Dotted Flight Track */}
        <div className="pointer-events-none absolute inset-x-7 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-primary/35" />

        {/* Origin & Destination Pins */}
        <span className="absolute left-3.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-white text-navy shadow-sm">
          <FontAwesomeIcon icon={faLocationDot} className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
        <span className="absolute right-3.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-white shadow-sm">
          <FontAwesomeIcon icon={faLocationDot} className="h-2.5 w-2.5" aria-hidden="true" />
        </span>

        {/* Gliding Aeroplane */}
        <div className="nimo-plane-glide absolute top-1/2 flex items-center justify-center">
          <span
            className={`flex items-center justify-center rounded-full bg-white text-primary shadow-md ring-2 ring-primary/20 ${
              compact ? "h-7 w-7" : "h-9 w-9"
            }`}
          >
            <FontAwesomeIcon
              icon={faPlane}
              className={compact ? "h-3.5 w-3.5" : "h-4 w-4"}
              aria-hidden="true"
            />
          </span>
        </div>
      </div>

      <p
        className={`mt-3 font-bold text-navy ${
          compact ? "text-xs" : "text-sm"
        }`}
      >
        {label}
      </p>
      {sublabel && (
        <p className="mt-0.5 text-[11px] text-muted">{sublabel}</p>
      )}
    </div>
  );
}
