"use client";

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFloppyDisk,
  faRotateLeft,
  faPlus,
  faTrash,
  faArrowUp,
  faArrowDown,
  faDesktop,
  faMobileScreenButton,
  faRotate,
  faArrowUpRightFromSquare,
  faWindowMaximize,
  faGripLines,
} from "@fortawesome/free-solid-svg-icons";
import { ImageUploadField } from "./ImageUploadField";
import { PageLinkInput } from "./PageLinkInput";
import { TravelLoader } from "@/components/TravelLoader";
import {
  getDefaultSiteLayout,
  type SiteLayoutDTO,
  type NavLinkItem,
} from "@/lib/siteLayoutDefaults";

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
}

export function HeaderFooterPanel({ showToast }: Props) {
  const [draft, setDraft] = useState<SiteLayoutDTO>(() => getDefaultSiteLayout());
  const [tab, setTabState] = useState<"header" | "footer">("header");

  const setTab = (next: "header" | "footer") => {
    setTabState(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("nimo_layout_subtab", next);
        const url = new URL(window.location.href);
        url.searchParams.set("sub", next);
        window.history.replaceState({}, "", url.toString());
      } catch {}
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("sub");
      const saved = fromUrl || window.localStorage.getItem("nimo_layout_subtab");
      if (saved === "header" || saved === "footer") setTabState(saved);
    } catch {}
  }, []);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewBust, setPreviewBust] = useState(() => Date.now());
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  const loadLayout = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/site-layout", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data?.header && data?.footer) {
          setDraft(data);
          setDirty(false);
        }
      }
    } catch {
      showToast("Failed to load header & footer config", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLayout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push live unsaved draft to preview iframe immediately
  useEffect(() => {
    if (!previewOpen || typeof window === "undefined") return;
    frameRef.current?.contentWindow?.postMessage(
      { type: "NIMO_LAYOUT_DRAFT", layout: draft },
      window.location.origin
    );
  }, [draft, previewOpen]);

  const updateHeader = (patch: Partial<SiteLayoutDTO["header"]>) => {
    setDraft((prev) => ({ ...prev, header: { ...prev.header, ...patch } }));
    setDirty(true);
  };

  const updateFooter = (patch: Partial<SiteLayoutDTO["footer"]>) => {
    setDraft((prev) => ({ ...prev, footer: { ...prev.footer, ...patch } }));
    setDirty(true);
  };

  const handleSave = async (openTab = false) => {
    setSaving(true);
    try {
      const res = await fetch("/api/site-layout", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.header) {
        showToast(data?.error || "Failed to save header & footer", "error");
        return;
      }
      setDraft(data);
      setDirty(false);
      const bust = Date.now();
      setPreviewBust(bust);
      showToast("Header & Footer saved & live across all pages!");
      if (openTab && typeof window !== "undefined") {
        window.open(`/?preview=${bust}`, "_blank", "noopener,noreferrer");
      }
    } catch {
      showToast("Network error saving layout", "error");
    } finally {
      setSaving(false);
    }
  };

  // Warn before closing tab with unsaved Header & Footer edits
  useEffect(() => {
    if (!dirty || typeof window === "undefined") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const handleReset = async () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm("Reset both Header and Footer back to factory Figma defaults?")
    ) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/site-layout", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.header) {
        setDraft(data);
        setDirty(false);
        setPreviewBust(Date.now());
        showToast("Header & Footer reset to Figma default!");
      } else {
        showToast("Reset failed", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const moveArr = <T,>(list: T[], from: number, to: number): T[] => {
    if (to < 0 || to >= list.length) return list;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
  };

  const renderLinksEditor = (
    title: string,
    links: NavLinkItem[],
    onUpdate: (next: NavLinkItem[]) => void
  ) => (
    <div className="space-y-2.5 rounded-xl border border-[#e3e6ee] bg-[#fafbfe] p-3.5 text-xs">
      <div className="flex items-center justify-between">
        <p className="font-bold text-navy">{title} ({links.length})</p>
        <button
          type="button"
          onClick={() => onUpdate([...links, { label: "New Link", href: "/" }])}
          className="inline-flex items-center gap-1 rounded-full bg-peach px-3 py-1 text-[10px] font-bold text-primary hover:bg-primary hover:text-white"
        >
          <FontAwesomeIcon icon={faPlus} className="h-2.5 w-2.5" aria-hidden="true" /> Add Link
        </button>
      </div>
      {links.map((lk, idx) => (
        <div key={idx} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
          <input
            placeholder="Label"
            value={lk.label}
            onChange={(e) => {
              const next = [...links];
              next[idx] = { ...next[idx], label: e.target.value };
              onUpdate(next);
            }}
            className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 sm:col-span-4"
          />
          <PageLinkInput
            value={lk.href}
            placeholder="/path or https://..."
            onChange={(val) => {
              const next = [...links];
              next[idx] = { ...next[idx], href: val };
              onUpdate(next);
            }}
            className="sm:col-span-5"
          />
          <div className="flex items-center justify-end gap-1 sm:col-span-3">
            <button
              type="button"
              disabled={idx === 0}
              onClick={() => onUpdate(moveArr(links, idx, idx - 1))}
              aria-label="Move link up"
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#e3e6ee] bg-white text-navy hover:bg-peach disabled:opacity-30"
            >
              <FontAwesomeIcon icon={faArrowUp} className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={idx === links.length - 1}
              onClick={() => onUpdate(moveArr(links, idx, idx + 1))}
              aria-label="Move link down"
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#e3e6ee] bg-white text-navy hover:bg-peach disabled:opacity-30"
            >
              <FontAwesomeIcon icon={faArrowDown} className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onUpdate(links.filter((_, i) => i !== idx))}
              aria-label="Remove link"
              className="ml-1 text-red-500 hover:text-red-700"
            >
              <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Header &amp; Footer Builder</h1>
          <p className="text-xs text-muted">
            Customize logo, announcement bar, navigation menus, dropdowns, footer columns, social links &amp; contact info
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 py-1.5 text-xs font-bold text-navy hover:bg-[#f8f9fc]"
          >
            <FontAwesomeIcon icon={faDesktop} className="h-3.5 w-3.5" aria-hidden="true" />
            {previewOpen ? "Hide Preview" : "Show Preview"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 py-1.5 text-xs font-bold text-gray-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faRotateLeft} className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Default
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-navy px-4 py-1.5 text-xs font-bold text-white hover:bg-navy-soft disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Saving..." : dirty ? "Save*" : "Save"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="btn-primary min-h-[38px] px-4 py-1.5 text-xs disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3 w-3" aria-hidden="true" />
            Save &amp; Preview
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex rounded-full bg-white p-1 shadow-sm ring-1 ring-[#e3e6ee]">
        <button
          type="button"
          onClick={() => setTab("header")}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-5 py-1.5 text-xs font-bold transition ${
            tab === "header" ? "bg-primary text-white shadow-pill" : "text-gray-600 hover:text-navy"
          }`}
        >
          <FontAwesomeIcon icon={faWindowMaximize} className="h-3.5 w-3.5" aria-hidden="true" />
          Header &amp; Menus
        </button>
        <button
          type="button"
          onClick={() => setTab("footer")}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-5 py-1.5 text-xs font-bold transition ${
            tab === "footer" ? "bg-primary text-white shadow-pill" : "text-gray-600 hover:text-navy"
          }`}
        >
          <FontAwesomeIcon icon={faGripLines} className="h-3.5 w-3.5" aria-hidden="true" />
          Footer &amp; Social
        </button>
      </div>

      <div className={`grid grid-cols-1 gap-5 ${previewOpen ? "xl:grid-cols-12" : ""}`}>
        <div className={`min-w-0 space-y-4 ${previewOpen ? "xl:col-span-7" : ""}`}>
          {loading ? (
            <div className="card-vt">
              <TravelLoader label="Loading header & footer..." sublabel="Fetching live menus & branding" />
            </div>
          ) : tab === "header" ? (
            /* ========== HEADER EDITOR ========== */
            <div className="space-y-4">
              {/* Brand & Logo */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <p className="text-sm font-bold text-navy">Brand &amp; Logo</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-navy">Brand Prefix (Dark)</label>
                    <input
                      value={draft.header.brandPrefix}
                      onChange={(e) => updateHeader({ brandPrefix: e.target.value })}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-navy">Brand Accent (Orange)</label>
                    <input
                      value={draft.header.brandAccent}
                      onChange={(e) => updateHeader({ brandAccent: e.target.value })}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <ImageUploadField
                  label="Header Logo (400×100)"
                  value={draft.header.logoUrl}
                  onChange={(url) => updateHeader({ logoUrl: url })}
                  folder="destinations"
                  placeholder="/svg/figma/logo_mark.svg"
                  fallbackSrc="/svg/figma/logo_mark.svg"
                  targetWidth={400}
                  targetHeight={100}
                  fitMode="contain"
                  defaultAutoFit={false}
                  showToast={showToast}
                />
              </div>

              {/* Announcement Bar */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-navy">Top Announcement Bar</p>
                  <label className="flex cursor-pointer items-center gap-2 font-bold text-navy">
                    <input
                      type="checkbox"
                      checked={draft.header.announcementEnabled}
                      onChange={(e) => updateHeader({ announcementEnabled: e.target.checked })}
                      className="h-4 w-4 accent-[#eb662b]"
                    />
                    Show Banner
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    placeholder="Announcement text..."
                    value={draft.header.announcementText}
                    onChange={(e) => updateHeader({ announcementText: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2 sm:col-span-2"
                  />
                  <PageLinkInput
                    placeholder="/plan-trip"
                    value={draft.header.announcementLink}
                    onChange={(val) => updateHeader({ announcementLink: val })}
                    inputClassName="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-xs outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Right Controls & CTA */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <p className="text-sm font-bold text-navy">Action Buttons &amp; Toggles</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-navy">Primary CTA Label</label>
                    <input
                      value={draft.header.ctaLabel}
                      onChange={(e) => updateHeader({ ctaLabel: e.target.value })}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-navy">Primary CTA Link</label>
                    <PageLinkInput
                      value={draft.header.ctaLink}
                      placeholder="/plan-trip"
                      onChange={(val) => updateHeader({ ctaLink: val })}
                      inputClassName="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-5 pt-1 font-bold text-navy">
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={draft.header.showCta}
                      onChange={(e) => updateHeader({ showCta: e.target.checked })}
                      className="h-4 w-4 accent-[#eb662b]"
                    />
                    Show CTA Button
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={draft.header.showCurrency}
                      onChange={(e) => updateHeader({ showCurrency: e.target.checked })}
                      className="h-4 w-4 accent-[#eb662b]"
                    />
                    Show Currency Switcher
                  </label>
                  <label className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={draft.header.showAuthButtons}
                      onChange={(e) => updateHeader({ showAuthButtons: e.target.checked })}
                      className="h-4 w-4 accent-[#eb662b]"
                    />
                    Show Login / Sign Up
                  </label>
                </div>
              </div>

              {/* Navigation Menu Items + Nested Dropdowns */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-navy">Navigation Menus &amp; Dropdowns</p>
                  <button
                    type="button"
                    onClick={() =>
                      updateHeader({
                        navItems: [
                          ...draft.header.navItems,
                          { id: `nav-${Date.now()}`, label: "New Menu", href: "/", children: [] },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-peach px-3.5 py-1.5 text-[11px] font-bold text-primary hover:bg-primary hover:text-white"
                  >
                    <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" /> Add Menu
                  </button>
                </div>

                <div className="space-y-3">
                  {draft.header.navItems.map((nav, ni) => (
                    <div key={nav.id} className="space-y-2.5 rounded-2xl border border-[#e3e6ee] p-3.5">
                      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
                        <input
                          value={nav.label}
                          placeholder="Menu Label"
                          onChange={(e) => {
                            const next = [...draft.header.navItems];
                            next[ni] = { ...next[ni], label: e.target.value };
                            updateHeader({ navItems: next });
                          }}
                          className="rounded-lg border border-[#e3e6ee] px-2.5 py-1.5 font-bold text-navy sm:col-span-5"
                        />
                        <PageLinkInput
                          value={nav.href}
                          placeholder="/path"
                          onChange={(val) => {
                            const next = [...draft.header.navItems];
                            next[ni] = { ...next[ni], href: val };
                            updateHeader({ navItems: next });
                          }}
                          className="sm:col-span-4"
                        />
                        <div className="flex items-center justify-end gap-1 sm:col-span-3">
                          <button
                            type="button"
                            disabled={ni === 0}
                            onClick={() => updateHeader({ navItems: moveArr(draft.header.navItems, ni, ni - 1) })}
                            aria-label="Move menu left"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#e3e6ee] text-navy hover:bg-peach disabled:opacity-30"
                          >
                            <FontAwesomeIcon icon={faArrowUp} className="h-2.5 w-2.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={ni === draft.header.navItems.length - 1}
                            onClick={() => updateHeader({ navItems: moveArr(draft.header.navItems, ni, ni + 1) })}
                            aria-label="Move menu right"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#e3e6ee] text-navy hover:bg-peach disabled:opacity-30"
                          >
                            <FontAwesomeIcon icon={faArrowDown} className="h-2.5 w-2.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateHeader({ navItems: draft.header.navItems.filter((_, i) => i !== ni) })}
                            aria-label="Delete menu"
                            className="ml-1 text-red-500 hover:text-red-700"
                          >
                            <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {renderLinksEditor("Dropdown Sub-Links", nav.children, (nextChildren) => {
                        const next = [...draft.header.navItems];
                        next[ni] = { ...next[ni], children: nextChildren };
                        updateHeader({ navItems: next });
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* ========== FOOTER EDITOR ========== */
            <div className="space-y-4">
              {/* Brand Bio & Logo */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <p className="text-sm font-bold text-navy">Footer Brand &amp; Bio</p>
                <input
                  value={draft.footer.brandName}
                  placeholder="Brand Name"
                  onChange={(e) => updateFooter({ brandName: e.target.value })}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                />
                <ImageUploadField
                  label="Footer Logo (400×100)"
                  value={draft.footer.logoUrl}
                  onChange={(url) => updateFooter({ logoUrl: url })}
                  folder="destinations"
                  placeholder="/svg/figma/logo_mark.svg"
                  fallbackSrc="/svg/figma/logo_mark.svg"
                  targetWidth={400}
                  targetHeight={100}
                  fitMode="contain"
                  defaultAutoFit={false}
                  showToast={showToast}
                />
                <textarea
                  rows={4}
                  value={draft.footer.bio}
                  placeholder="Company bio paragraph..."
                  onChange={(e) => updateFooter({ bio: e.target.value })}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                />
              </div>

              {/* Contact Info */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <p className="text-sm font-bold text-navy">Footer Contact Details</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={draft.footer.contactTitle}
                    placeholder="Section Title (Contact)"
                    onChange={(e) => updateFooter({ contactTitle: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                  <input
                    value={draft.footer.phone}
                    placeholder="Phone"
                    onChange={(e) => updateFooter({ phone: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                  <input
                    value={draft.footer.email}
                    placeholder="Email"
                    onChange={(e) => updateFooter({ email: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                  <input
                    value={draft.footer.address}
                    placeholder="Full Address"
                    onChange={(e) => updateFooter({ address: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                </div>
              </div>

              {/* Columns & Links */}
              <div className="card-vt space-y-4 p-5 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-navy">Column 1 Heading</label>
                    <input
                      value={draft.footer.col1Title}
                      onChange={(e) => updateFooter({ col1Title: e.target.value })}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-navy">Column 2 Heading</label>
                    <input
                      value={draft.footer.col2Title}
                      onChange={(e) => updateFooter({ col2Title: e.target.value })}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                    />
                  </div>
                </div>
                {renderLinksEditor("Column 1 Links (Company)", draft.footer.col1Links, (next) =>
                  updateFooter({ col1Links: next })
                )}
                <div className="pt-1">
                  <label className="mb-1 block font-bold text-navy">Destinations Column Heading</label>
                  <input
                    value={draft.footer.destinationsTitle}
                    onChange={(e) => updateFooter({ destinationsTitle: e.target.value })}
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                </div>
                {renderLinksEditor("Destinations Column Links", draft.footer.destinationsLinks, (next) =>
                  updateFooter({ destinationsLinks: next })
                )}
                {renderLinksEditor("Column 3 Links (Support)", draft.footer.col2Links, (next) =>
                  updateFooter({ col2Links: next })
                )}
              </div>

              {/* Newsletter & Trust Strip */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-navy">Newsletter &amp; Trust Strip</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex cursor-pointer items-center gap-2 font-bold text-navy">
                      <input
                        type="checkbox"
                        checked={draft.footer.showNewsletter}
                        onChange={(e) => updateFooter({ showNewsletter: e.target.checked })}
                        className="h-4 w-4 accent-[#eb662b]"
                      />
                      Show Newsletter
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-bold text-navy">
                      <input
                        type="checkbox"
                        checked={draft.footer.showTrustStrip}
                        onChange={(e) => updateFooter({ showTrustStrip: e.target.checked })}
                        className="h-4 w-4 accent-[#eb662b]"
                      />
                      Show Trust Strip
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    placeholder="Newsletter Heading"
                    value={draft.footer.newsletterTitle}
                    onChange={(e) => updateFooter({ newsletterTitle: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                  <input
                    placeholder="Newsletter Subtitle"
                    value={draft.footer.newsletterSubtitle}
                    onChange={(e) => updateFooter({ newsletterSubtitle: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-navy">WhatsApp Number (Optional — for Chat on WhatsApp pill)</label>
                  <input
                    placeholder="+91 98765 43210 (leave blank to inherit from Settings)"
                    value={draft.footer.whatsappNumber}
                    onChange={(e) => updateFooter({ whatsappNumber: e.target.value })}
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                </div>
              </div>

              {/* Social Links */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <p className="text-sm font-bold text-navy">Social Media Links</p>
                <input
                  value={draft.footer.socialTitle}
                  placeholder="Section Title (Connect With Us)"
                  onChange={(e) => updateFooter({ socialTitle: e.target.value })}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(["linkedin", "facebook", "instagram", "twitter", "youtube"] as const).map((key) => (
                    <div key={key}>
                      <label className="mb-1 block font-bold capitalize text-navy">{key} URL</label>
                      <input
                        placeholder={`https://${key}.com/... (leave blank to hide)`}
                        value={draft.footer.socialLinks[key] ?? ""}
                        onChange={(e) =>
                          updateFooter({
                            socialLinks: { ...draft.footer.socialLinks, [key]: e.target.value },
                          })
                        }
                        className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Home Review Strip */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-navy">Home &ldquo;Our Customers Love&rdquo; Strip</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex cursor-pointer items-center gap-2 font-bold text-navy">
                      <input
                        type="checkbox"
                        checked={draft.footer.showCurrency}
                        onChange={(e) => updateFooter({ showCurrency: e.target.checked })}
                        className="h-4 w-4 accent-[#eb662b]"
                      />
                      Show Currency Switcher
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 font-bold text-navy">
                      <input
                        type="checkbox"
                        checked={draft.footer.showReviewStripOnHome}
                        onChange={(e) => updateFooter({ showReviewStripOnHome: e.target.checked })}
                        className="h-4 w-4 accent-[#eb662b]"
                      />
                      Show on Home
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    placeholder="Title"
                    value={draft.footer.reviewTitle}
                    onChange={(e) => updateFooter({ reviewTitle: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                  <input
                    placeholder="Subtitle"
                    value={draft.footer.reviewSubtitle}
                    onChange={(e) => updateFooter({ reviewSubtitle: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                  <input
                    placeholder="Google Rating (4.7/5.0)"
                    value={draft.footer.googleRating}
                    onChange={(e) => updateFooter({ googleRating: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                  <input
                    placeholder="Reviews Count (2300+ Reviews)"
                    value={draft.footer.googleReviewsCount}
                    onChange={(e) => updateFooter({ googleReviewsCount: e.target.value })}
                    className="rounded-xl border border-[#e3e6ee] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-navy">Strip Photos (one URL per line)</label>
                  <textarea
                    rows={4}
                    value={(draft.footer.reviewPhotos ?? []).join("\n")}
                    onChange={(e) =>
                      updateFooter({
                        reviewPhotos: e.target.value
                          .split(/\r?\n/)
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 font-mono text-[11px]"
                  />
                </div>
              </div>

              {/* Copyright & Legal */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <p className="text-sm font-bold text-navy">Copyright &amp; Legal Links</p>
                <input
                  value={draft.footer.copyrightText}
                  onChange={(e) => updateFooter({ copyrightText: e.target.value })}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2"
                />
                {renderLinksEditor("Legal Links", draft.footer.legalLinks, (next) =>
                  updateFooter({ legalLinks: next })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Live Preview Right Sidebar */}
        {previewOpen && (
          <aside className="xl:col-span-5">
            <div className="card-vt sticky top-20 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-navy px-4 py-3 text-white">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Live Layout Preview</p>
                  <p className="text-xs font-bold">{tab === "header" ? "Header & Navigation" : "Footer & Contact"}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    aria-label="Desktop preview"
                    className={`rounded-lg p-1.5 ${previewDevice === "desktop" ? "bg-primary text-white" : "bg-white/10 text-white/80 hover:bg-white/20"}`}
                  >
                    <FontAwesomeIcon icon={faDesktop} className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    aria-label="Mobile preview"
                    className={`rounded-lg p-1.5 ${previewDevice === "mobile" ? "bg-primary text-white" : "bg-white/10 text-white/80 hover:bg-white/20"}`}
                  >
                    <FontAwesomeIcon icon={faMobileScreenButton} className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewBust(Date.now())}
                    aria-label="Reload preview"
                    className="rounded-lg bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
                  >
                    <FontAwesomeIcon icon={faRotate} className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <a
                    href={`/?preview=${previewBust}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open live site"
                    className="rounded-lg bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
                  >
                    <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
              {dirty && (
                <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-[11px] font-semibold text-amber-800">
                  Live draft synced in preview — click <strong>Save</strong> to publish site-wide.
                </div>
              )}
              <div className="flex justify-center bg-[#e9edf5] p-3">
                <div
                  className={`overflow-hidden rounded-xl border border-[#d4dae8] bg-white shadow-md transition-all ${
                    previewDevice === "mobile" ? "w-[375px] max-w-full" : "w-full"
                  }`}
                >
                  <iframe
                    ref={frameRef}
                    key={previewBust}
                    src={tab === "footer" ? `/contact?preview=${previewBust}` : `/?preview=${previewBust}`}
                    title="Header & Footer Live Preview"
                    onLoad={() => {
                      if (typeof window !== "undefined") {
                        frameRef.current?.contentWindow?.postMessage(
                          { type: "NIMO_LAYOUT_DRAFT", layout: draft },
                          window.location.origin
                        );
                      }
                    }}
                    className="h-[620px] w-full border-0"
                  />
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
