"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLink } from "@fortawesome/free-solid-svg-icons";

export interface RouteOption {
  label: string;
  href: string;
  group: "Page" | "Package" | "Destination" | "Theme" | "Blog";
}

const FALLBACK_ROUTES: RouteOption[] = [
  { label: "Home Page", href: "/", group: "Page" },
  { label: "All Tour Packages", href: "/packages", group: "Page" },
  { label: "Plan Your Trip", href: "/plan-trip", group: "Page" },
  { label: "About Us", href: "/about", group: "Page" },
  { label: "Contact Us", href: "/contact", group: "Page" },
  { label: "Testimonials", href: "/testimonials", group: "Page" },
  { label: "Travelogs / Blogs", href: "/blogs", group: "Page" },
  { label: "FAQs", href: "/faqs", group: "Page" },
  { label: "Site Map (XML)", href: "/sitemap.xml", group: "Page" },
  { label: "Admin Console", href: "/admin", group: "Page" },
];

// Simple module-level cache so multiple inputs share one fetch
let cachedRoutes: RouteOption[] | null = null;
let inflight: Promise<RouteOption[]> | null = null;

async function fetchAvailableRoutes(): Promise<RouteOption[]> {
  if (cachedRoutes) return cachedRoutes;
  if (inflight) return inflight;
  inflight = fetch("/api/admin/routes")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const list = Array.isArray(d?.routes) && d.routes.length > 0 ? d.routes : FALLBACK_ROUTES;
      cachedRoutes = list;
      return list;
    })
    .catch(() => FALLBACK_ROUTES)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

const GROUP_STYLE: Record<RouteOption["group"], string> = {
  Page: "bg-blue-50 text-blue-700",
  Package: "bg-peach text-primary",
  Destination: "bg-green-50 text-green-700",
  Theme: "bg-purple-50 text-purple-700",
  Blog: "bg-amber-50 text-amber-700",
};

interface Props {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
}

export function PageLinkInput({
  value,
  onChange,
  placeholder = "/path or https://...",
  className = "",
  inputClassName = "",
}: Props) {
  const [routes, setRoutes] = useState<RouteOption[]>(cachedRoutes ?? FALLBACK_ROUTES);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetchAvailableRoutes().then((list) => {
      if (active) setRoutes(list);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const matches = useMemo(() => {
    const q = (value ?? "").trim().toLowerCase().replace(/^\/+/, "");
    if (!q) return routes.slice(0, 12);
    return routes
      .filter(
        (r) =>
          r.label.toLowerCase().includes(q) ||
          r.href.toLowerCase().includes(q) ||
          r.group.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [routes, value]);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        className={
          inputClassName ||
          "w-full rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-primary"
        }
      />

      {open && matches.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-xl border border-[#e3e6ee] bg-white p-1.5 shadow-xl">
          <p className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-muted">
            <FontAwesomeIcon icon={faLink} className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
            Available Pages &amp; Routes
          </p>
          {matches.map((item, idx) => (
            <button
              key={`${item.href}-${idx}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(item.href);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-peach/50"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold text-navy">{item.label}</p>
                <p className="truncate font-mono text-[10px] text-muted">{item.href}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${GROUP_STYLE[item.group]}`}>
                {item.group}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
