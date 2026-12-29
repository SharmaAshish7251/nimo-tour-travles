"use client";

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faChevronDown, faGlobe } from "@fortawesome/free-solid-svg-icons";
import type { CurrencyCode } from "@/lib/utils";

interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
}

const CURRENCIES: CurrencyMeta[] = [
  { code: "INR", symbol: "₹", label: "Indian Rupee" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "AED", symbol: "د.إ", label: "UAE Dirham" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
];

interface Props {
  value: CurrencyCode;
  onChange: (next: CurrencyCode) => void;
  variant?: "header" | "footer" | "mobile";
  className?: string;
}

export function CurrencySwitcher({
  value,
  onChange,
  variant = "header",
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const active = CURRENCIES.find((c) => c.code === value) ?? CURRENCIES[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = CURRENCIES.findIndex((c) => c.code === value);
        const nextIdx =
          e.key === "ArrowDown"
            ? (idx + 1) % CURRENCIES.length
            : (idx - 1 + CURRENCIES.length) % CURRENCIES.length;
        onChange(CURRENCIES[nextIdx].code);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, value, onChange]);

  const handleSelect = (code: CurrencyCode) => {
    onChange(code);
    setOpen(false);
  };

  if (variant === "mobile") {
    return (
      <div className={`space-y-2 ${className}`}>
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
          <FontAwesomeIcon icon={faGlobe} className="h-3 w-3 text-primary" aria-hidden="true" />
          Currency
        </p>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          {CURRENCIES.map((c) => {
            const selected = c.code === value;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => onChange(c.code)}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                  selected
                    ? "border-primary bg-peach text-primary"
                    : "border-[#e6e9f2] bg-white text-navy hover:border-primary/40"
                }`}
              >
                <span className="text-[11px] opacity-80">{c.symbol}</span>
                <span>{c.code}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const isFooter = variant === "footer";

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Select currency, current ${active.label}`}
        className={
          isFooter
            ? `inline-flex min-h-[34px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition ${
                open
                  ? "border-primary/60 bg-white/10 text-white"
                  : "border-white/15 bg-white/5 text-white/90 hover:border-white/30 hover:bg-white/10"
              }`
            : `inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-bold transition ${
                open
                  ? "bg-peach/80 text-primary"
                  : "text-[#3b3f54] hover:bg-navy/[0.04] hover:text-navy"
              }`
        }
      >
        <FontAwesomeIcon
          icon={faGlobe}
          className={`h-3.5 w-3.5 ${
            isFooter ? "text-primary" : open ? "text-primary" : "text-muted"
          }`}
          aria-hidden="true"
        />
        <span className="tracking-tight">{active.code}</span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className={`h-2.5 w-2.5 opacity-70 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Currency options"
          className={
            isFooter
              ? "absolute bottom-full right-0 z-50 mb-2 w-56 rounded-2xl border border-white/15 bg-[#111834] p-1.5 shadow-[0_18px_45px_-12px_rgba(0,0,0,0.55)]"
              : "absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-[#eceef4] bg-white p-1.5 shadow-[0_18px_45px_-12px_rgba(11,16,38,0.18)]"
          }
        >
          <p
            className={`px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-wider ${
              isFooter ? "text-white/45" : "text-muted"
            }`}
          >
            Display Currency
          </p>
          <div className="space-y-0.5">
            {CURRENCIES.map((c) => {
              const selected = c.code === value;
              return (
                <button
                  key={c.code}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => handleSelect(c.code)}
                  className={
                    isFooter
                      ? `flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                          selected
                            ? "bg-primary/20 text-white"
                            : "text-white/80 hover:bg-white/10 hover:text-white"
                        }`
                      : `flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                          selected
                            ? "bg-peach/80 text-navy"
                            : "text-navy hover:bg-[#f5f6fb]"
                        }`
                  }
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${
                      selected
                        ? "bg-primary text-white"
                        : isFooter
                        ? "bg-white/10 text-white/85"
                        : "bg-[#f1f3f9] text-navy"
                    }`}
                  >
                    {c.symbol}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold leading-tight">{c.code}</span>
                    <span
                      className={`block truncate text-[10px] leading-tight ${
                        isFooter ? "text-white/55" : "text-muted"
                      }`}
                    >
                      {c.label}
                    </span>
                  </span>
                  {selected && (
                    <FontAwesomeIcon
                      icon={faCheck}
                      className="h-3 w-3 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
