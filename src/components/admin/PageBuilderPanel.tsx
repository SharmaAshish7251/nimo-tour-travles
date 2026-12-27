"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGripVertical,
  faEye,
  faEyeSlash,
  faChevronDown,
  faChevronUp,
  faArrowUp,
  faArrowDown,
  faFloppyDisk,
  faArrowUpRightFromSquare,
  faRotateLeft,
  faDesktop,
  faMobileScreenButton,
  faRotate,
  faMagnifyingGlass,
  faLayerGroup,
  faCircleCheck,
  faTriangleExclamation,
  faGlobe,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { ImageUploadField } from "./ImageUploadField";
import { PageLinkInput } from "./PageLinkInput";
import { TravelLoader } from "@/components/TravelLoader";
import {
  DEFAULT_PAGES,
  getDefaultPageConfig,
  type PageConfigDTO,
  type PageSectionConfig,
} from "@/lib/pageDefaults";

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
  onRequestConfirm?: (label: string, onConfirm: () => Promise<void>) => void;
}

function calcSeoScore(page: PageConfigDTO): {
  score: number;
  checks: { label: string; ok: boolean; hint: string }[];
} {
  const titleLen = (page?.seo?.metaTitle ?? "").trim().length;
  const descLen = (page?.seo?.metaDescription ?? "").trim().length;
  const hasKeywords = (page?.seo?.keywords ?? "").trim().length > 0;
  const hasOgImage = (page?.seo?.ogImage ?? "").trim().length > 0;
  const isIndexable = page?.seo?.robotsIndex !== false;

  const checks = [
    {
      label: "Meta title (30–65 chars)",
      ok: titleLen >= 30 && titleLen <= 65,
      hint: `${titleLen} chars`,
    },
    {
      label: "Meta description (100–165 chars)",
      ok: descLen >= 100 && descLen <= 165,
      hint: `${descLen} chars`,
    },
    {
      label: "Keywords defined",
      ok: hasKeywords,
      hint: hasKeywords ? "Added" : "Missing",
    },
    {
      label: "Open Graph share image",
      ok: hasOgImage,
      hint: hasOgImage ? "Ready" : "Missing",
    },
    {
      label: "Search engine indexing ON",
      ok: isIndexable,
      hint: isIndexable ? "index, follow" : "noindex",
    },
  ];

  const passed = checks.filter((c) => c.ok).length;
  return { score: Math.round((passed / checks.length) * 100), checks };
}

export function PageBuilderPanel({ showToast }: Props) {
  const [pages, setPages] = useState<PageConfigDTO[]>(DEFAULT_PAGES);
  const [activeSlug, setActiveSlug] = useState("home");
  const [draft, setDraft] = useState<PageConfigDTO>(() => getDefaultPageConfig("home"));
  const [editorTab, setEditorTabState] = useState<"sections" | "seo">("sections");
  const [expandedId, setExpandedIdState] = useState<string | null>("hero");

  const setEditorTab = (next: "sections" | "seo") => {
    setEditorTabState(next);
    try { window.localStorage.setItem("nimo_pb_mode", next); } catch {}
  };

  const setExpandedId = (next: string | null) => {
    setExpandedIdState(next);
    try {
      if (next) window.localStorage.setItem("nimo_pb_expanded", next);
      else window.localStorage.removeItem("nimo_pb_expanded");
    } catch {}
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const m = window.localStorage.getItem("nimo_pb_mode");
      if (m === "sections" || m === "seo") setEditorTabState(m);
      const ex = window.localStorage.getItem("nimo_pb_expanded");
      if (ex) setExpandedIdState(ex);
    } catch {}
  }, []);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Drag-and-drop state
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // Right preview sidebar state
  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewBust, setPreviewBust] = useState(() => Date.now());
  const previewFrameRef = useRef<HTMLIFrameElement | null>(null);

  // Push unsaved draft instantly to preview iframe (zero-latency WYSIWYG)
  useEffect(() => {
    if (!previewOpen || typeof window === "undefined") return;
    const win = previewFrameRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { type: "NIMO_PAGE_DRAFT", slug: draft.slug, config: draft },
      window.location.origin
    );
  }, [draft, previewOpen]);

  // Warn before closing tab with unsaved page builder edits
  useEffect(() => {
    if (!dirty || typeof window === "undefined") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const loadPages = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pages", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        const list: PageConfigDTO[] = Array.isArray(d?.pages) && d.pages.length > 0 ? d.pages : DEFAULT_PAGES;
        setPages(list);
        const savedSlug = typeof window !== "undefined" ? window.localStorage.getItem("nimo_pb_slug") : null;
        const urlPage = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("page") : null;
        const targetSlug = urlPage || savedSlug || activeSlug;
        const match = list.find((p) => p.slug === targetSlug) ?? list[0];
        setActiveSlug(match.slug);
        setDraft(JSON.parse(JSON.stringify(match)));
        const savedExpanded = typeof window !== "undefined" ? window.localStorage.getItem("nimo_pb_expanded") : null;
        if (savedExpanded && match.sections?.some((s) => s.id === savedExpanded)) {
          setExpandedIdState(savedExpanded);
        } else {
          setExpandedIdState(match.sections?.[0]?.id ?? null);
        }
        setDirty(false);
      } else {
        showToast("Could not load saved pages — showing defaults", "error");
      }
    } catch {
      showToast("Network error loading pages", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectPage = (slug: string) => {
    const found = pages.find((p) => p.slug === slug) ?? getDefaultPageConfig(slug);
    setActiveSlug(slug);
    setDraft(JSON.parse(JSON.stringify(found)));
    setExpandedId(found.sections?.[0]?.id ?? null);
    setDirty(false);
    setPreviewBust(Date.now());
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("nimo_pb_slug", slug);
        const url = new URL(window.location.href);
        url.searchParams.set("page", slug);
        window.history.replaceState({}, "", url.toString());
      } catch {}
    }
  };

  const seoReport = useMemo(() => calcSeoScore(draft), [draft]);

  const updateSection = (id: string, patch: Partial<PageSectionConfig>) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    setDirty(true);
  };

  const moveSection = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= draft.sections.length || fromIdx === toIdx) return;
    setDraft((prev) => {
      const next = [...prev.sections];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return {
        ...prev,
        sections: next.map((s, idx) => ({ ...s, order: idx })),
      };
    });
    setDirty(true);
  };

  const handleSave = async (openInNewTab = false) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.page) {
        showToast(data?.error || "Failed to save page", "error");
        return;
      }
      const saved: PageConfigDTO = data.page;
      setDraft(JSON.parse(JSON.stringify(saved)));
      setPages((prev) => prev.map((p) => (p.slug === saved.slug ? saved : p)));
      setDirty(false);
      const bust = Date.now();
      setPreviewBust(bust);
      showToast(`${saved.label} saved & live cache refreshed!`);
      if (openInNewTab && typeof window !== "undefined") {
        window.open(`${saved.path}${saved.path.includes("?") ? "&" : "?"}preview=${bust}`, "_blank", "noopener,noreferrer");
      }
    } catch {
      showToast("Network error saving page", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRevertSaved = () => {
    const saved = pages.find((p) => p.slug === activeSlug) ?? getDefaultPageConfig(activeSlug);
    setDraft(JSON.parse(JSON.stringify(saved)));
    setDirty(false);
    setPreviewBust(Date.now());
    showToast("Reverted to last saved version");
  };

  const handleReset = async () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Reset "${draft.label}" back to the factory Figma defaults? Any custom edits on this page will be overwritten.`)
    ) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: activeSlug }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.page) {
        const def: PageConfigDTO = data.page;
        setDraft(JSON.parse(JSON.stringify(def)));
        setPages((prev) => prev.map((p) => (p.slug === def.slug ? def : p)));
        setDirty(false);
        setPreviewBust(Date.now());
        showToast(`${def.label} reset to Figma default!`);
      } else {
        showToast(data?.error || "Reset failed", "error");
      }
    } catch {
      showToast("Network error resetting page", "error");
    } finally {
      setSaving(false);
    }
  };

  const previewUrl = `${draft.path}${draft.path.includes("?") ? "&" : "?"}preview=${previewBust}`;
  const enabledCount = draft.sections.filter((s) => s.enabled).length;

  return (
    <div className="space-y-4">
      {/* Header & Global Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Pages &amp; SEO Builder</h1>
          <p className="text-xs text-muted">
            Drag &amp; drop to rearrange sections, toggle visibility, edit content &amp; optimize SEO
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
          {dirty && (
            <button
              type="button"
              disabled={saving}
              onClick={handleRevertSaved}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              Revert Saved
            </button>
          )}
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
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-navy px-4 py-1.5 text-xs font-bold text-white transition hover:bg-navy-soft disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Saving..." : dirty ? "Save Changes*" : "Save"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="btn-primary inline-flex min-h-[38px] items-center gap-1.5 px-4 py-1.5 text-xs disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3 w-3" aria-hidden="true" />
            Save &amp; Preview
          </button>
        </div>
      </div>

      {/* Page Selector Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {pages.map((p) => {
          const score = calcSeoScore(p).score;
          const active = p.slug === activeSlug;
          return (
            <button
              key={p.slug}
              type="button"
              onClick={() => selectPage(p.slug)}
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? "border-primary bg-primary text-white shadow-pill"
                  : "border-[#e3e6ee] bg-white text-navy hover:bg-peach/50"
              }`}
            >
              <FontAwesomeIcon icon={faGlobe} className="h-3 w-3" aria-hidden="true" />
              <span>{p.path === "/" ? "Home (/)" : p.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  active
                    ? "bg-white/25 text-white"
                    : score >= 80
                    ? "bg-green-50 text-green-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {score}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Split Workspace: Editor (Left) + Live Preview Sidebar (Right) */}
      <div className={`grid grid-cols-1 gap-5 ${previewOpen ? "xl:grid-cols-12" : ""}`}>
        {/* LEFT EDITOR */}
        <div className={`min-w-0 space-y-4 ${previewOpen ? "xl:col-span-7" : ""}`}>
          {/* Mode Tabs & Page Status */}
          <div className="card-vt flex flex-wrap items-center justify-between gap-3 p-3.5">
            <div className="inline-flex rounded-full bg-[#f3f5fa] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setEditorTab("sections")}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-4 py-1.5 transition ${
                  editorTab === "sections" ? "bg-white text-navy shadow-sm" : "text-gray-600 hover:text-navy"
                }`}
              >
                <FontAwesomeIcon icon={faLayerGroup} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Sections ({enabledCount}/{draft.sections.length})
              </button>
              <button
                type="button"
                onClick={() => setEditorTab("seo")}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-4 py-1.5 transition ${
                  editorTab === "seo" ? "bg-white text-navy shadow-sm" : "text-gray-600 hover:text-navy"
                }`}
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                SEO &amp; Social ({seoReport.score}%)
              </button>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-navy">
              <input
                type="checkbox"
                checked={draft.isPublished !== false}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, isPublished: e.target.checked }));
                  setDirty(true);
                }}
                className="h-4 w-4 accent-[#eb662b]"
              />
              Published Live
            </label>
          </div>

          {loading ? (
            <div className="card-vt">
              <TravelLoader
                label="Loading page builder configuration..."
                sublabel="Preparing sections, live preview & SEO settings"
              />
            </div>
          ) : editorTab === "sections" ? (
            /* ========== DRAG & DROP SECTIONS BUILDER ========== */
            <div className="space-y-2.5">
              <p className="px-1 text-[11px] font-semibold text-muted">
                Tip: Drag the grip handle <FontAwesomeIcon icon={faGripVertical} className="mx-0.5 h-3 w-3" aria-hidden="true" /> to reorder sections, or use the arrows on mobile. Click a row to edit its content, image, limit &amp; filter.
              </p>

              {draft.sections.map((sec, idx) => {
                const isExpanded = expandedId === sec.id;
                const isDropTarget = dragOverIdx === idx && dragIdx !== idx;
                return (
                  <div
                    key={sec.id}
                    draggable
                    onDragStart={(e) => {
                      setDragIdx(idx);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", String(idx));
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverIdx !== idx) setDragOverIdx(idx);
                    }}
                    onDragLeave={() => {
                      if (dragOverIdx === idx) setDragOverIdx(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const raw = e.dataTransfer.getData("text/plain");
                      const from = dragIdx !== null ? dragIdx : Number(raw);
                      if (Number.isFinite(from)) moveSection(from, idx);
                      setDragIdx(null);
                      setDragOverIdx(null);
                    }}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setDragOverIdx(null);
                    }}
                    className={`card-vt overflow-hidden border transition ${
                      isDropTarget
                        ? "border-primary ring-2 ring-primary/30"
                        : sec.enabled
                        ? "border-[#e6e9f2]"
                        : "border-dashed border-gray-300 opacity-75"
                    }`}
                  >
                    {/* Section Row Header */}
                    <div className="flex flex-wrap items-center gap-2 px-3.5 py-3">
                      <span
                        title="Drag to reorder"
                        className="cursor-grab text-muted hover:text-navy active:cursor-grabbing"
                      >
                        <FontAwesomeIcon icon={faGripVertical} className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#f3f5fa] text-[10px] font-extrabold text-navy">
                        {idx + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : sec.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-bold text-navy">{sec.label}</p>
                        <p className="truncate text-[10px] text-muted">
                          {sec.title || "Default heading"} • Limit: {Number(sec.limit) || 1}
                          {sec.filterTag ? ` • Filter: ${sec.filterTag}` : ""}
                        </p>
                      </button>

                      {/* Accessible Reorder Arrows */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, idx - 1)}
                          aria-label={`Move ${sec.label} up`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e3e6ee] text-navy hover:bg-[#f3f5fa] disabled:opacity-30"
                        >
                          <FontAwesomeIcon icon={faArrowUp} className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.sections.length - 1}
                          onClick={() => moveSection(idx, idx + 1)}
                          aria-label={`Move ${sec.label} down`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e3e6ee] text-navy hover:bg-[#f3f5fa] disabled:opacity-30"
                        >
                          <FontAwesomeIcon icon={faArrowDown} className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Show / Hide Toggle */}
                      <button
                        type="button"
                        onClick={() => updateSection(sec.id, { enabled: !sec.enabled })}
                        className={`inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                          sec.enabled
                            ? "bg-green-50 text-green-700 hover:bg-green-100"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                      >
                        <FontAwesomeIcon icon={sec.enabled ? faEye : faEyeSlash} className="h-3 w-3" aria-hidden="true" />
                        {sec.enabled ? "Visible" : "Hidden"}
                      </button>

                      {/* Expand Editor Toggle */}
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : sec.id)}
                        aria-label={isExpanded ? "Collapse section" : "Edit section"}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-[#f3f5fa] hover:text-navy"
                      >
                        <FontAwesomeIcon icon={isExpanded ? faChevronUp : faChevronDown} className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Section Inline Editor */}
                    {isExpanded && (
                      <div className="space-y-3 border-t border-[#f0f2f7] bg-[#fafbfe] p-4 text-xs">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block font-bold text-navy">Heading / Title</label>
                            <input
                              value={sec.title ?? ""}
                              onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                              className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-bold text-navy">Subtitle / Highlight</label>
                            <input
                              value={sec.subtitle ?? ""}
                              onChange={(e) => updateSection(sec.id, { subtitle: e.target.value })}
                              className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-bold text-navy">Badge / Tagline</label>
                            <input
                              value={sec.badge ?? ""}
                              onChange={(e) => updateSection(sec.id, { badge: e.target.value })}
                              placeholder="Optional highlight badge"
                              className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="mb-1 block font-bold text-navy">Items to Show</label>
                              <input
                                type="number"
                                min={1}
                                max={12}
                                step={1}
                                value={Math.round(Number(sec.limit) || 4)}
                                onChange={(e) =>
                                  updateSection(sec.id, {
                                    limit: Math.min(12, Math.max(1, Math.round(Number(e.target.value) || 1))),
                                  })
                                }
                                className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block font-bold text-navy">Filter / Tag</label>
                              <input
                                value={sec.filterTag ?? ""}
                                onChange={(e) => updateSection(sec.id, { filterTag: e.target.value })}
                                placeholder="e.g. Dubai"
                                className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="mb-1 block font-bold text-navy">CTA Button Label</label>
                            <input
                              value={sec.ctaText ?? ""}
                              onChange={(e) => updateSection(sec.id, { ctaText: e.target.value })}
                              placeholder="e.g. See all"
                              className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-bold text-navy">CTA Button Link</label>
                            <PageLinkInput
                              value={sec.ctaLink ?? ""}
                              onChange={(val) => updateSection(sec.id, { ctaLink: val })}
                              placeholder="/packages"
                              inputClassName="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-xs outline-none focus:border-primary"
                            />
                          </div>
                        </div>

                        {sec.id === "trending" && (
                          <div className="space-y-3 rounded-xl border border-primary/20 bg-white p-3.5">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                              Carousel Controls
                            </p>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                              <div>
                                <label className="mb-1 block font-bold text-navy">Cards (Mobile)</label>
                                <input
                                  type="number"
                                  min={1}
                                  max={3}
                                  step={1}
                                  value={Math.min(3, Math.max(1, Math.round(Number(sec.extra?.visibleMobile) || 2)))}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: {
                                        ...(sec.extra ?? {}),
                                        visibleMobile: Math.min(3, Math.max(1, Math.round(Number(e.target.value) || 2))),
                                      },
                                    })
                                  }
                                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block font-bold text-navy">Cards (Tablet)</label>
                                <input
                                  type="number"
                                  min={2}
                                  max={4}
                                  step={1}
                                  value={Math.min(4, Math.max(2, Math.round(Number(sec.extra?.visibleTablet) || 3)))}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: {
                                        ...(sec.extra ?? {}),
                                        visibleTablet: Math.min(4, Math.max(2, Math.round(Number(e.target.value) || 3))),
                                      },
                                    })
                                  }
                                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block font-bold text-navy">Cards (Desktop)</label>
                                <input
                                  type="number"
                                  min={3}
                                  max={6}
                                  step={1}
                                  value={Math.min(6, Math.max(3, Math.round(Number(sec.extra?.visibleDesktop) || 6)))}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: {
                                        ...(sec.extra ?? {}),
                                        visibleDesktop: Math.min(6, Math.max(3, Math.round(Number(e.target.value) || 6))),
                                      },
                                    })
                                  }
                                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block font-bold text-navy">Autoplay (Sec)</label>
                                <input
                                  type="number"
                                  min={2}
                                  max={15}
                                  step={1}
                                  value={Math.min(15, Math.max(2, Math.round(Number(sec.extra?.intervalSec) || 4)))}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: {
                                        ...(sec.extra ?? {}),
                                        intervalSec: Math.min(15, Math.max(2, Math.round(Number(e.target.value) || 4))),
                                      },
                                    })
                                  }
                                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                                />
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-5 pt-1 font-bold text-navy">
                              <label className="flex cursor-pointer items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={sec.extra?.autoplay !== false}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: { ...(sec.extra ?? {}), autoplay: e.target.checked },
                                    })
                                  }
                                  className="h-4 w-4 accent-[#eb662b]"
                                />
                                Autoplay
                              </label>
                              <label className="flex cursor-pointer items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={sec.extra?.showArrows !== false}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: { ...(sec.extra ?? {}), showArrows: e.target.checked },
                                    })
                                  }
                                  className="h-4 w-4 accent-[#eb662b]"
                                />
                                Show Arrows (← →)
                              </label>
                              <label className="flex cursor-pointer items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={sec.extra?.showDots !== false}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: { ...(sec.extra ?? {}), showDots: e.target.checked },
                                    })
                                  }
                                  className="h-4 w-4 accent-[#eb662b]"
                                />
                                Show Dots
                              </label>
                            </div>
                          </div>
                        )}

                        {sec.id === "contact-hero" && (
                          <div className="space-y-3 rounded-xl border border-primary/20 bg-white p-3.5">
                            <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                              Quick Contact Details
                            </p>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <label className="mb-1 block font-bold text-navy">Phone Number</label>
                                <input
                                  value={sec.extra?.phone ?? ""}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: { ...(sec.extra ?? {}), phone: e.target.value },
                                    })
                                  }
                                  placeholder="+91 12345 78901"
                                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block font-bold text-navy">Email Address</label>
                                <input
                                  value={sec.extra?.email ?? ""}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: { ...(sec.extra ?? {}), email: e.target.value },
                                    })
                                  }
                                  placeholder="info@nimotravels.com"
                                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block font-bold text-navy">Support Label</label>
                                <input
                                  value={sec.extra?.chatLabel ?? ""}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: { ...(sec.extra ?? {}), chatLabel: e.target.value },
                                    })
                                  }
                                  placeholder="Unhappy Concerns"
                                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block font-bold text-navy">Support Link Text</label>
                                <input
                                  value={sec.extra?.chatButton ?? ""}
                                  onChange={(e) =>
                                    updateSection(sec.id, {
                                      extra: { ...(sec.extra ?? {}), chatButton: e.target.value },
                                    })
                                  }
                                  placeholder="Chat with us"
                                  className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {sec.id === "contact-offices" && (
                          <div className="space-y-3 rounded-xl border border-primary/20 bg-white p-3.5">
                            <div className="flex items-center justify-between">
                              <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                                Office Locations (Address, Email &amp; Phone)
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  const list = Array.isArray(sec.extra?.offices) ? [...sec.extra.offices] : [];
                                  list.push({
                                    city: "New City",
                                    address: "",
                                    email: "info@nimotravels.com",
                                    phone: "+91 12345 78901",
                                    mapUrl: "",
                                  });
                                  updateSection(sec.id, {
                                    extra: { ...(sec.extra ?? {}), offices: list },
                                    limit: Math.max(Number(sec.limit) || 4, list.length),
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-full bg-peach px-3 py-1 text-[10px] font-bold text-primary hover:bg-primary hover:text-white"
                              >
                                <FontAwesomeIcon icon={faPlus} className="h-2.5 w-2.5" aria-hidden="true" />
                                Add Office
                              </button>
                            </div>
                            <div className="space-y-2.5">
                              {(Array.isArray(sec.extra?.offices) ? sec.extra.offices : []).map((o: any, oi: number) => (
                                <div key={oi} className="space-y-2 rounded-xl border border-[#e3e6ee] bg-[#fafbfe] p-3">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-navy">Office #{oi + 1}</span>
                                    <button
                                      type="button"
                                      aria-label={`Remove office ${oi + 1}`}
                                      onClick={() => {
                                        const list = (Array.isArray(sec.extra?.offices) ? sec.extra.offices : []).filter(
                                          (_: any, idx: number) => idx !== oi
                                        );
                                        updateSection(sec.id, {
                                          extra: { ...(sec.extra ?? {}), offices: list },
                                        });
                                      }}
                                      className="text-red-500 hover:text-red-700"
                                    >
                                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    <input
                                      placeholder="City (e.g. Delhi)"
                                      value={o?.city ?? ""}
                                      onChange={(e) => {
                                        const list = [...(Array.isArray(sec.extra?.offices) ? sec.extra.offices : [])];
                                        list[oi] = { ...(list[oi] ?? {}), city: e.target.value };
                                        updateSection(sec.id, { extra: { ...(sec.extra ?? {}), offices: list } });
                                      }}
                                      className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5"
                                    />
                                    <input
                                      placeholder="Email"
                                      value={o?.email ?? ""}
                                      onChange={(e) => {
                                        const list = [...(Array.isArray(sec.extra?.offices) ? sec.extra.offices : [])];
                                        list[oi] = { ...(list[oi] ?? {}), email: e.target.value };
                                        updateSection(sec.id, { extra: { ...(sec.extra ?? {}), offices: list } });
                                      }}
                                      className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5"
                                    />
                                    <input
                                      placeholder="Phone Number"
                                      value={o?.phone ?? ""}
                                      onChange={(e) => {
                                        const list = [...(Array.isArray(sec.extra?.offices) ? sec.extra.offices : [])];
                                        list[oi] = { ...(list[oi] ?? {}), phone: e.target.value };
                                        updateSection(sec.id, { extra: { ...(sec.extra ?? {}), offices: list } });
                                      }}
                                      className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5"
                                    />
                                  </div>
                                  <textarea
                                    rows={2}
                                    placeholder="Full street address..."
                                    value={o?.address ?? ""}
                                    onChange={(e) => {
                                      const list = [...(Array.isArray(sec.extra?.offices) ? sec.extra.offices : [])];
                                      list[oi] = { ...(list[oi] ?? {}), address: e.target.value };
                                      updateSection(sec.id, { extra: { ...(sec.extra ?? {}), offices: list } });
                                    }}
                                    className="w-full rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5"
                                  />
                                  <input
                                    type="url"
                                    placeholder="Google Maps link (defaults to # if blank)"
                                    value={o?.mapUrl ?? ""}
                                    onChange={(e) => {
                                      const list = [...(Array.isArray(sec.extra?.offices) ? sec.extra.offices : [])];
                                      list[oi] = { ...(list[oi] ?? {}), mapUrl: e.target.value };
                                      updateSection(sec.id, { extra: { ...(sec.extra ?? {}), offices: list } });
                                    }}
                                    className="w-full rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {sec.id === "about-stats" && (
                          <div className="space-y-2.5 rounded-xl border border-primary/20 bg-white p-3.5">
                            <div className="flex items-center justify-between">
                              <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                                Metrics Cards
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  const list = Array.isArray(sec.extra?.stats) ? [...sec.extra.stats] : [];
                                  list.push({ value: "100+", label: "New Metric" });
                                  updateSection(sec.id, {
                                    extra: { ...(sec.extra ?? {}), stats: list },
                                    limit: Math.max(Number(sec.limit) || 6, list.length),
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-full bg-peach px-3 py-1 text-[10px] font-bold text-primary hover:bg-primary hover:text-white"
                              >
                                <FontAwesomeIcon icon={faPlus} className="h-2.5 w-2.5" aria-hidden="true" />
                                Add Metric
                              </button>
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {(Array.isArray(sec.extra?.stats) ? sec.extra.stats : []).map((st: any, si: number) => (
                                <div key={si} className="flex items-center gap-2 rounded-lg border border-[#e3e6ee] bg-[#fafbfe] p-2">
                                  <input
                                    placeholder="Value (e.g. 240+)"
                                    value={st?.value ?? ""}
                                    onChange={(e) => {
                                      const list = [...(Array.isArray(sec.extra?.stats) ? sec.extra.stats : [])];
                                      list[si] = { ...(list[si] ?? {}), value: e.target.value };
                                      updateSection(sec.id, { extra: { ...(sec.extra ?? {}), stats: list } });
                                    }}
                                    className="w-24 rounded-lg border border-[#e3e6ee] bg-white px-2 py-1"
                                  />
                                  <input
                                    placeholder="Label"
                                    value={st?.label ?? ""}
                                    onChange={(e) => {
                                      const list = [...(Array.isArray(sec.extra?.stats) ? sec.extra.stats : [])];
                                      list[si] = { ...(list[si] ?? {}), label: e.target.value };
                                      updateSection(sec.id, { extra: { ...(sec.extra ?? {}), stats: list } });
                                    }}
                                    className="min-w-0 flex-1 rounded-lg border border-[#e3e6ee] bg-white px-2 py-1"
                                  />
                                  <button
                                    type="button"
                                    aria-label={`Remove metric ${si + 1}`}
                                    onClick={() => {
                                      const list = (Array.isArray(sec.extra?.stats) ? sec.extra.stats : []).filter(
                                        (_: any, idx: number) => idx !== si
                                      );
                                      updateSection(sec.id, { extra: { ...(sec.extra ?? {}), stats: list } });
                                    }}
                                    className="text-red-500 hover:text-red-700"
                                  >
                                    <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {sec.id === "about-leaders" && (
                          <div className="space-y-2.5 rounded-xl border border-primary/20 bg-white p-3.5">
                            <div className="flex items-center justify-between">
                              <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                                Leadership Team Cards
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  const list = Array.isArray(sec.extra?.leaders) ? [...sec.extra.leaders] : [];
                                  list.push({ name: "Team Member", role: "Role", img: "/images/figma/raw_13.jpeg" });
                                  updateSection(sec.id, {
                                    extra: { ...(sec.extra ?? {}), leaders: list },
                                    limit: Math.max(Number(sec.limit) || 4, list.length),
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-full bg-peach px-3 py-1 text-[10px] font-bold text-primary hover:bg-primary hover:text-white"
                              >
                                <FontAwesomeIcon icon={faPlus} className="h-2.5 w-2.5" aria-hidden="true" />
                                Add Leader
                              </button>
                            </div>
                            <div className="space-y-2.5">
                              {(Array.isArray(sec.extra?.leaders) ? sec.extra.leaders : []).map((ld: any, li: number) => (
                                <div key={li} className="space-y-2 rounded-xl border border-[#e3e6ee] bg-[#fafbfe] p-3">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-navy">Leader #{li + 1}</span>
                                    <button
                                      type="button"
                                      aria-label={`Remove leader ${li + 1}`}
                                      onClick={() => {
                                        const list = (Array.isArray(sec.extra?.leaders) ? sec.extra.leaders : []).filter(
                                          (_: any, idx: number) => idx !== li
                                        );
                                        updateSection(sec.id, { extra: { ...(sec.extra ?? {}), leaders: list } });
                                      }}
                                      className="text-red-500 hover:text-red-700"
                                    >
                                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    <input
                                      placeholder="Full Name"
                                      value={ld?.name ?? ""}
                                      onChange={(e) => {
                                        const list = [...(Array.isArray(sec.extra?.leaders) ? sec.extra.leaders : [])];
                                        list[li] = { ...(list[li] ?? {}), name: e.target.value };
                                        updateSection(sec.id, { extra: { ...(sec.extra ?? {}), leaders: list } });
                                      }}
                                      className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5"
                                    />
                                    <input
                                      placeholder="Role / Title"
                                      value={ld?.role ?? ""}
                                      onChange={(e) => {
                                        const list = [...(Array.isArray(sec.extra?.leaders) ? sec.extra.leaders : [])];
                                        list[li] = { ...(list[li] ?? {}), role: e.target.value };
                                        updateSection(sec.id, { extra: { ...(sec.extra ?? {}), leaders: list } });
                                      }}
                                      className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5"
                                    />
                                  </div>
                                  <ImageUploadField
                                    label="Photo (400×400)"
                                    value={ld?.img ?? ""}
                                    onChange={(url) => {
                                      const list = [...(Array.isArray(sec.extra?.leaders) ? sec.extra.leaders : [])];
                                      list[li] = { ...(list[li] ?? {}), img: url };
                                      updateSection(sec.id, { extra: { ...(sec.extra ?? {}), leaders: list } });
                                    }}
                                    folder="destinations"
                                    placeholder="/images/figma/raw_13.jpeg"
                                    fallbackSrc="/images/figma/raw_13.jpeg"
                                    targetWidth={400}
                                    targetHeight={400}
                                    fitMode="cover"
                                    showToast={showToast}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {sec.id === "featured-banner" && (
                          <div className="max-w-xs">
                            <label className="mb-1 block font-bold text-navy">Featured Price (INR)</label>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={Math.round(Number(sec.extra?.priceBase) || 62983)}
                              onChange={(e) =>
                                updateSection(sec.id, {
                                  extra: { ...(sec.extra ?? {}), priceBase: Math.round(Number(e.target.value) || 0) },
                                })
                              }
                              className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                            />
                          </div>
                        )}

                        <ImageUploadField
                          label="Section Background / Banner Image"
                          value={sec.image ?? ""}
                          onChange={(url) => updateSection(sec.id, { image: url })}
                          folder="destinations"
                          placeholder="/images/figma/raw_18.png"
                          fallbackSrc="/images/figma/raw_18.png"
                          showToast={showToast}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* ========== SEO & SOCIAL OPTIMIZATION ========== */
            <div className="space-y-4">
              {/* Google Search Preview */}
              <div className="card-vt p-5">
                <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-muted">
                  Google Search Result Preview
                </p>
                <div className="rounded-xl border border-[#e8ebf2] bg-white p-4">
                  <p className="truncate text-[11px] text-[#202124]">
                    https://nimotravels.com{draft.path === "/" ? "" : draft.path}
                  </p>
                  <p className="mt-0.5 truncate text-base font-medium text-[#1a0dab]">
                    {draft.seo.metaTitle || draft.label}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#4d5156]">
                    {draft.seo.metaDescription || "Add a compelling meta description to improve click-through rate."}
                  </p>
                </div>

                {/* SEO Score & Checklist */}
                <div className="mt-4 flex items-center justify-between text-xs font-bold">
                  <span className="text-navy">SEO Readiness Score</span>
                  <span className={seoReport.score >= 80 ? "text-green-600" : "text-amber-600"}>
                    {seoReport.score}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#eef0f6]">
                  <div
                    className={`h-full rounded-full transition-all ${seoReport.score >= 80 ? "bg-green-500" : "bg-amber-500"}`}
                    style={{ width: `${seoReport.score}%` }}
                  />
                </div>
                <div className="mt-3 grid grid-cols-1 gap-1.5 text-[11px] sm:grid-cols-2">
                  {seoReport.checks.map((c) => (
                    <div key={c.label} className="flex items-center justify-between rounded-lg bg-[#f8f9fc] px-2.5 py-1.5">
                      <span className="flex items-center gap-1.5 font-medium text-gray-700">
                        <FontAwesomeIcon
                          icon={c.ok ? faCircleCheck : faTriangleExclamation}
                          className={`h-3 w-3 ${c.ok ? "text-green-600" : "text-amber-500"}`}
                          aria-hidden="true"
                        />
                        {c.label}
                      </span>
                      <span className="text-[10px] font-bold text-muted">{c.hint}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Meta Fields */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <p className="text-sm font-bold text-navy">Search Metadata</p>
                <div>
                  <div className="mb-1 flex justify-between font-bold text-navy">
                    <label>Meta Title</label>
                    <span className={draft.seo.metaTitle.length > 65 ? "text-red-500" : "text-muted"}>
                      {draft.seo.metaTitle.length} / 65
                    </span>
                  </div>
                  <input
                    value={draft.seo.metaTitle}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, seo: { ...prev.seo, metaTitle: e.target.value } }));
                      setDirty(true);
                    }}
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between font-bold text-navy">
                    <label>Meta Description</label>
                    <span className={draft.seo.metaDescription.length > 165 ? "text-red-500" : "text-muted"}>
                      {draft.seo.metaDescription.length} / 165
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={draft.seo.metaDescription}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, seo: { ...prev.seo, metaDescription: e.target.value } }));
                      setDirty(true);
                    }}
                    className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-navy">Meta Keywords (comma-separated)</label>
                    <input
                      value={draft.seo.keywords}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, seo: { ...prev.seo, keywords: e.target.value } }));
                        setDirty(true);
                      }}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-navy">Canonical URL (optional)</label>
                    <input
                      value={draft.seo.canonicalUrl}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, seo: { ...prev.seo, canonicalUrl: e.target.value } }));
                        setDirty(true);
                      }}
                      placeholder={`https://nimotravels.com${draft.path}`}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-navy">Structured Data (Schema.org)</label>
                    <select
                      value={draft.seo.structuredDataType}
                      onChange={(e) => {
                        setDraft((prev) => ({
                          ...prev,
                          seo: { ...prev.seo, structuredDataType: e.target.value as any },
                        }));
                        setDirty(true);
                      }}
                      className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2"
                    >
                      <option value="TravelAgency">TravelAgency</option>
                      <option value="WebPage">WebPage</option>
                      <option value="CollectionPage">CollectionPage</option>
                      <option value="FAQPage">FAQPage</option>
                      <option value="Blog">Blog</option>
                      <option value="ContactPage">ContactPage</option>
                      <option value="AboutPage">AboutPage</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-end gap-4 pb-2 font-bold text-navy">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={draft.seo.robotsIndex}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, seo: { ...prev.seo, robotsIndex: e.target.checked } }));
                          setDirty(true);
                        }}
                        className="h-4 w-4 accent-[#eb662b]"
                      />
                      Index
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={draft.seo.robotsFollow}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, seo: { ...prev.seo, robotsFollow: e.target.checked } }));
                          setDirty(true);
                        }}
                        className="h-4 w-4 accent-[#eb662b]"
                      />
                      Follow
                    </label>
                  </div>
                </div>
              </div>

              {/* Open Graph / Social */}
              <div className="card-vt space-y-3 p-5 text-xs">
                <p className="text-sm font-bold text-navy">Open Graph &amp; Social Share</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-navy">OG Title</label>
                    <input
                      value={draft.seo.ogTitle}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, seo: { ...prev.seo, ogTitle: e.target.value } }));
                        setDirty(true);
                      }}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-navy">OG Description</label>
                    <input
                      value={draft.seo.ogDescription}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, seo: { ...prev.seo, ogDescription: e.target.value } }));
                        setDirty(true);
                      }}
                      className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <ImageUploadField
                  label="OG Social Share Image"
                  value={draft.seo.ogImage}
                  onChange={(url) => {
                    setDraft((prev) => ({ ...prev, seo: { ...prev.seo, ogImage: url } }));
                    setDirty(true);
                  }}
                  folder="destinations"
                  placeholder="/images/figma/raw_18.png"
                  fallbackSrc="/images/figma/raw_18.png"
                  showToast={showToast}
                />
              </div>
            </div>
          )}
        </div>

        {/* RIGHT LIVE PREVIEW SIDEBAR */}
        {previewOpen && (
          <aside className="xl:col-span-5">
            <div className="card-vt sticky top-20 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8ebf2] bg-navy px-4 py-3 text-white">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Live Preview</p>
                  <p className="truncate text-xs font-bold">{draft.path}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    aria-label="Desktop preview"
                    className={`rounded-lg p-1.5 text-xs ${previewDevice === "desktop" ? "bg-primary text-white" : "bg-white/10 text-white/80 hover:bg-white/20"}`}
                  >
                    <FontAwesomeIcon icon={faDesktop} className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    aria-label="Mobile preview"
                    className={`rounded-lg p-1.5 text-xs ${previewDevice === "mobile" ? "bg-primary text-white" : "bg-white/10 text-white/80 hover:bg-white/20"}`}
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
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open live page in new tab"
                    className="rounded-lg bg-white/10 p-1.5 text-white/80 hover:bg-white/20"
                  >
                    <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {dirty && (
                <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-[11px] font-semibold text-amber-800">
                  Live draft synced in preview — click <strong>Save</strong> to publish changes.
                </div>
              )}

              <div className="flex justify-center bg-[#e9edf5] p-3">
                <div
                  className={`overflow-hidden rounded-xl border border-[#d4dae8] bg-white shadow-md transition-all ${
                    previewDevice === "mobile" ? "w-[375px] max-w-full" : "w-full"
                  }`}
                >
                  <iframe
                    ref={previewFrameRef}
                    key={`${draft.slug}-${previewBust}`}
                    src={previewUrl}
                    title={`Live preview of ${draft.label}`}
                    onLoad={() => {
                      if (typeof window !== "undefined") {
                        previewFrameRef.current?.contentWindow?.postMessage(
                          { type: "NIMO_PAGE_DRAFT", slug: draft.slug, config: draft },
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
