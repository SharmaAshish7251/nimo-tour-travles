"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faXmark,
  faBox,
  faBriefcase,
  faCommentDots,
  faGlobe,
  faFileLines,
  faArrowRight,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import type { AdminSection } from "./adminTypes";

interface NavItem {
  id: AdminSection;
  label: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  navItems: NavItem[];
  packages: any[];
  bookings: any[];
  enquiries: any[];
  destinations: any[];
  blogs: any[];
  users: any[];
  onNavigate: (section: AdminSection) => void;
  onEditPackage: (pkg: any) => void;
  onSelectBooking: (booking: any) => void;
  onSelectEnquiry: (enquiry: any) => void;
}

interface ResultItem {
  id: string;
  group: string;
  label: string;
  sublabel?: string;
  icon: any;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  navItems,
  packages,
  bookings,
  enquiries,
  destinations,
  blogs,
  users,
  onNavigate,
  onEditPackage,
  onSelectBooking,
  onSelectEnquiry,
}: Props) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const timer = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const results = useMemo<ResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const out: ResultItem[] = [];

    for (const n of navItems) {
      if (!q || n.label.toLowerCase().includes(q) || n.id.toLowerCase().includes(q)) {
        out.push({
          id: `nav-${n.id}`,
          group: "Navigation",
          label: n.label,
          sublabel: `Jump to ${n.label}`,
          icon: faArrowRight,
          action: () => {
            onNavigate(n.id);
            onClose();
          },
        });
      }
    }

    const pushMatches = (
      items: any[],
      group: string,
      icon: any,
      getLabel: (x: any) => string,
      getSub: (x: any) => string,
      onPick: (x: any) => void
    ) => {
      let count = 0;
      for (const item of items) {
        const label = getLabel(item);
        const sub = getSub(item);
        if (!q || label.toLowerCase().includes(q) || sub.toLowerCase().includes(q)) {
          out.push({
            id: `${group}-${item?._id || label}-${count}`,
            group,
            label,
            sublabel: sub,
            icon,
            action: () => {
              onPick(item);
              onClose();
            },
          });
          count++;
          if (count >= (q ? 5 : 2)) break;
        }
      }
    };

    pushMatches(
      packages,
      "Packages",
      faBox,
      (p) => String(p?.title || "Untitled Package"),
      (p) => String(p?.destinationName || p?.slug || ""),
      (p) => {
        onNavigate("packages");
        onEditPackage(p);
      }
    );
    pushMatches(
      bookings,
      "Bookings",
      faBriefcase,
      (b) => `${b?.referenceCode || "BK"} · ${b?.customerName || ""}`,
      (b) => String(b?.title || b?.customerEmail || ""),
      (b) => onSelectBooking(b)
    );
    pushMatches(
      enquiries,
      "Enquiries",
      faCommentDots,
      (e) => `${e?.referenceCode || "ENQ"} · ${e?.customerName || ""}`,
      (e) => String(e?.title || e?.customerEmail || ""),
      (e) => onSelectEnquiry(e)
    );
    pushMatches(
      destinations,
      "Destinations",
      faGlobe,
      (d) => String(d?.name || ""),
      (d) => String(d?.country || d?.region || ""),
      () => onNavigate("destinations")
    );
    pushMatches(
      blogs,
      "Blogs",
      faFileLines,
      (b) => String(b?.title || ""),
      (b) => String(b?.category || ""),
      () => onNavigate("cms")
    );
    pushMatches(
      users,
      "Users",
      faUsers,
      (u) => String(u?.name || u?.email || ""),
      (u) => `${u?.email || ""} · ${u?.role || "customer"}`,
      () => onNavigate("users")
    );

    return out.slice(0, 28);
  }, [
    query,
    navItems,
    packages,
    bookings,
    enquiries,
    destinations,
    blogs,
    users,
    onNavigate,
    onEditPackage,
    onSelectBooking,
    onSelectEnquiry,
    onClose,
  ]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/50 p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Admin command palette"
        className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[#eef0f5] px-4 py-3">
          <FontAwesomeIcon icon={faMagnifyingGlass} className="h-4 w-4 text-primary" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search packages, bookings, enquiries, customers, or jump to tab..."
            className="w-full bg-transparent text-sm text-navy outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f3f5fa] text-navy hover:bg-[#e5e8f0]"
          >
            <FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-muted">
              No matches for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={r.action}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-peach/60"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#f3f5fa] text-navy">
                  <FontAwesomeIcon icon={r.icon} className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-navy">{r.label}</p>
                  {r.sublabel && <p className="truncate text-[11px] text-muted">{r.sublabel}</p>}
                </div>
                <span className="shrink-0 rounded-full bg-[#f3f5fa] px-2 py-0.5 text-[10px] font-bold text-muted">
                  {r.group}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#eef0f5] bg-[#f8f9fc] px-4 py-2 text-[10px] text-muted">
          <span>Tip: Press Ctrl+K / Cmd+K anywhere in Admin</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
