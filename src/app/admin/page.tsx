"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGaugeHigh,
  faBox,
  faBriefcase,
  faCommentDots,
  faGlobe,
  faFileLines,
  faGear,
  faPlus,
  faTrash,
  faArrowLeft,
  faCircleCheck,
  faUsers,
  faIndianRupeeSign,
  faDatabase,
  faRotate,
  faMagnifyingGlass,
  faTriangleExclamation,
  faTableList,
  faColumns,
  faXmark,
  faChartLine,
  faWallet,
  faPercent,
  faBars,
  faStar,
  faEye,
  faPenToSquare,
  faArrowRight,
  faCalendarDays,
  faFileExcel,
  faFilePdf,
  faCopy,
  faPaperPlane,
  faLock,
  faHotel,
  faFire,
  faLayerGroup,
  faWindowMaximize,
  faImages,
  faRightFromBracket,
  faPhone,
  faEnvelope,
  faChevronRight,
  faChevronDown,
  faCircleUser,
} from "@fortawesome/free-solid-svg-icons";
import { faInstagram, faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { buildWhatsAppUrl, formatClientWhatsAppMessage } from "@/lib/whatsapp";
import { useApp } from "@/components/AppProvider";
import { formatPrice } from "@/lib/utils";
import {
  exportToExcel,
  exportWorkbookExcel,
  exportToPdf,
  exportDetailPdf,
  formatMoneyForExport,
  type ExportColumn,
} from "@/lib/exportData";
import { DEFAULT_PRICING_CONFIG, normalizePricingConfig, type PricingConfig } from "@/lib/pricing";
import { PricingEnginePanel } from "@/components/admin/PricingEnginePanel";
import {
  PackageEditorForm,
  createEmptyPackageDraft,
  normalizePackageToDraft,
  type FullPackageDraft,
} from "@/components/admin/PackageEditorForm";
import { BookingFulfillmentEditor } from "@/components/admin/BookingFulfillmentEditor";
import { CatalogPanel } from "@/components/admin/CatalogPanel";
import { PageBuilderPanel } from "@/components/admin/PageBuilderPanel";
import { HeaderFooterPanel } from "@/components/admin/HeaderFooterPanel";
import { ReviewsPanel } from "@/components/admin/ReviewsPanel";
import {
  faWandMagicSparkles,
} from "@fortawesome/free-solid-svg-icons";
import { InstagramPanel } from "@/components/admin/InstagramPanel";
import { AdvisorLogsPanel } from "@/components/admin/AdvisorLogsPanel";
import { AdminProfilePanel } from "@/components/admin/AdminProfilePanel";
import { CustomizeDashboardDrawer } from "@/components/admin/CustomizeDashboardDrawer";
import {
  getDefaultAdminLayout,
  normalizeAdminLayout,
  type AdminLayoutConfig,
  type SidebarGroupId,
} from "@/lib/adminLayoutDefaults";
import { AuditLogPanel } from "@/components/admin/AuditLogPanel";
import { TravelLoader } from "@/components/TravelLoader";
import { DashboardPanel } from "@/components/admin/DashboardPanel";
import { EnquiriesPanel } from "@/components/admin/EnquiriesPanel";
import { BookingsPanel } from "@/components/admin/BookingsPanel";
import { DestinationsPanel } from "@/components/admin/DestinationsPanel";
import { CmsPanel } from "@/components/admin/CmsPanel";
import { MediaLibraryPanel } from "@/components/admin/MediaLibraryPanel";
import { QuickCreateModal } from "@/components/admin/QuickCreateModal";
import { CommandPalette } from "@/components/admin/CommandPalette";
import { PackagesPanel } from "@/components/admin/PackagesPanel";
import { UsersPanel } from "@/components/admin/UsersPanel";
import { ConfirmDeleteModal } from "@/components/admin/ConfirmDeleteModal";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import {
  ENQUIRY_STATUS_STYLE,
  type AdminSection,
} from "@/components/admin/adminTypes";

const VALID_SECTIONS: AdminSection[] = [
  "dashboard",
  "enquiries",
  "bookings",
  "advisor",
  "packages",
  "catalog",
  "destinations",
  "media",
  "pages",
  "layout",
  "cms",
  "instagram",
  "reviews",
  "users",
  "settings",
  "profile",
];

function isValidSection(v: string | null): v is AdminSection {
  return Boolean(v && (VALID_SECTIONS as string[]).includes(v));
}

export default function AdminPage() {
  const router = useRouter();
  const { user, setUser, authLoading, openAuthModal, showToast, currency } = useApp();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [savingLayout, setSavingLayout] = useState(false);
  const [adminLayout, setAdminLayout] = useState<AdminLayoutConfig>(() => getDefaultAdminLayout());
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("nimo_sidebar_collapsed");
      if (raw) setCollapsedGroups(JSON.parse(raw));
    } catch {}
  }, []);

  const toggleSidebarGroup = (label: string) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [label]: !prev[label] };
      try {
        window.localStorage.setItem("nimo_sidebar_collapsed", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!profileMenuRef.current?.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!logoutModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loggingOut) setLogoutModalOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [logoutModalOpen, loggingOut]);

  useEffect(() => {
    if (!user || (user.role !== "admin" && user.role !== "agent")) return;
    fetch("/api/admin/preferences", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.layout) setAdminLayout(normalizeAdminLayout(d.layout));
      })
      .catch(() => {});
  }, [user]);

  const handleSaveAdminLayout = async () => {
    setSavingLayout(true);
    try {
      const res = await fetch("/api/admin/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ layout: adminLayout }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Could not save layout", "error");
        return;
      }
      if (d?.layout) setAdminLayout(normalizeAdminLayout(d.layout));
      setCustomizeOpen(false);
      showToast("Dashboard & sidebar layout saved!");
    } catch {
      showToast("Network error saving layout", "error");
    } finally {
      setSavingLayout(false);
    }
  };

  const handleResetAdminLayout = async () => {
    setSavingLayout(true);
    try {
      const res = await fetch("/api/admin/preferences", { method: "POST" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Could not reset layout", "error");
        return;
      }
      setAdminLayout(d?.layout ? normalizeAdminLayout(d.layout) : getDefaultAdminLayout());
      showToast("Layout reset to default");
    } catch {
      showToast("Network error resetting layout", "error");
    } finally {
      setSavingLayout(false);
    }
  };

  const handleAdminLogout = async () => {
    setLoggingOut(true);
    setProfileMenuOpen(false);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        showToast("Could not sign out right now", "error");
        return;
      }
      setLogoutModalOpen(false);
      setUser(null);
      showToast("Signed out successfully");
      router.push("/");
    } catch {
      showToast("Network error while signing out", "error");
    } finally {
      setLoggingOut(false);
    }
  };
  const [section, setSectionState] = useState<AdminSection>("dashboard");

  const setSection = (next: AdminSection) => {
    setSectionState(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("nimo_admin_tab", next);
        const url = new URL(window.location.href);
        url.searchParams.set("tab", next);
        window.history.replaceState({}, "", url.toString());
      } catch {
        // safe no-op
      }
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get("tab");
      const fromStorage = window.localStorage.getItem("nimo_admin_tab");
      if (isValidSection(fromUrl)) {
        setSectionState(fromUrl);
        window.localStorage.setItem("nimo_admin_tab", fromUrl);
      } else if (isValidSection(fromStorage)) {
        setSectionState(fromStorage);
        const url = new URL(window.location.href);
        url.searchParams.set("tab", fromStorage);
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // safe no-op
    }
  }, []);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [quickCreateKind, setQuickCreateKind] = useState<"booking" | "enquiry" | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const hasRestoredPkgRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  const [stats, setStats] = useState<any>({});
  const [integrations, setIntegrations] = useState<{
    mongodb?: boolean;
    instagram?: boolean;
    instagramAppConfigured?: boolean;
    email?: boolean;
    emailProvider?: "smtp" | "resend" | "none";
    jwt?: boolean;
    ai?: boolean;
    aiModel?: string;
  } | null>(null);
  const [requestedSettingsTab, setRequestedSettingsTab] = useState<
    "brand" | "pricing" | "integrations" | "system" | null
  >(null);
  const [pipeline, setPipeline] = useState<Record<string, number>>({});
  const [destBreakdown, setDestBreakdown] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // CRM & Ops UI state
  const [enqFilter, setEnqFilter] = useState("all");
  const [bkFilter, setBkFilter] = useState("all");
  const [selectedEnq, setSelectedEnq] = useState<any | null>(null);
  const [selectedBk, setSelectedBk] = useState<any | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);
  const [brandSettings, setBrandSettings] = useState({
    brandName: "NIMO-Travels",
    baseCurrency: "INR",
    contactEmail: "info@nimotravels.com",
    contactPhone: "+91 12345 78901",
    whatsappNumber: "",
    siteUrl: "",
    gstNumber: "",
    invoiceFooter: "",
  });
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Warn before unloading tab with unsaved brand/pricing settings
  useEffect(() => {
    if (!settingsDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [settingsDirty]);

  // Package Create / Edit Full Editor
  const [newPkgOpen, setNewPkgOpen] = useState(false);
  const [editingPkgMode, setEditingPkgMode] = useState<"create" | "edit">("create");
  const [editingPkgDraft, setEditingPkgDraft] = useState<FullPackageDraft>(() => createEmptyPackageDraft());
  const [pkgEditorKey, setPkgEditorKey] = useState(0);
  const [savingPkg, setSavingPkg] = useState(false);

  // P0 Safety: Delete confirmation modal
  const [confirmDelete, setConfirmDelete] = useState<{ label: string; onConfirm: () => Promise<void> } | null>(null);

  // Global Ctrl+K / Cmd+K shortcut + Escape closes active drawers/modals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === "Escape") {
        if (confirmDelete) setConfirmDelete(null);
        else if (quickCreateKind) setQuickCreateKind(null);
        else if (selectedBk) setSelectedBk(null);
        else if (selectedEnq) setSelectedEnq(null);
        else if (mobileNavOpen) setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDelete, quickCreateKind, selectedBk, selectedEnq, mobileNavOpen]);

  // P1 Drawer Reply / Note inputs
  const [replyText, setReplyText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteVisibility, setNoteVisibility] = useState<"shared" | "internal">("shared");

  const isAuthorizedAdmin = Boolean(user && (user.role === "admin" || user.role === "agent"));

  const loadAll = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [res, sRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/settings/pricing", { cache: "no-store" }),
      ]);
      if (sRes.ok) {
        const s = await sRes.json();
        if (s?.pricingConfig) setPricingConfig(normalizePricingConfig(s.pricingConfig));
        setBrandSettings({
          brandName: s?.brandName || "NIMO-Travels",
          baseCurrency: s?.baseCurrency || "INR",
          contactEmail: s?.contactEmail || "info@nimotravels.com",
          contactPhone: s?.contactPhone || "+91 12345 78901",
          whatsappNumber: s?.whatsappNumber || "",
          siteUrl: s?.siteUrl || "",
          gstNumber: s?.gstNumber || "",
          invoiceFooter: s?.invoiceFooter || "",
        });
        setSettingsDirty(false);
      }
      if (res.ok) {
        const d = await res.json();
        setDbConnected(Boolean(d?.connected));
        if (d?.integrations) setIntegrations(d.integrations);
        setStats(d?.stats ?? {});
        setPipeline(d?.pipeline ?? {});
        setDestBreakdown(Array.isArray(d?.destinationBreakdown) ? d.destinationBreakdown : []);
        setPackages(Array.isArray(d?.packages) ? d.packages : []);
        // Re-open the exact package the user was editing before reload (once on initial load)
        if (!silent && !hasRestoredPkgRef.current && typeof window !== "undefined") {
          hasRestoredPkgRef.current = true;
          try {
            const urlPkg = new URLSearchParams(window.location.search).get("pkg");
            const savedPkgSlug = urlPkg || window.localStorage.getItem("nimo_pkg_editing_slug");
            if (savedPkgSlug && Array.isArray(d?.packages)) {
              const found = d.packages.find((p: any) => p?.slug === savedPkgSlug);
              if (found) {
                setEditingPkgMode("edit");
                setEditingPkgDraft(normalizePackageToDraft(found));
                setPkgEditorKey((k) => k + 1);
                setNewPkgOpen(true);
              }
            }
          } catch {}
        }
        setEnquiries(Array.isArray(d?.enquiries) ? d.enquiries : []);
        setBookings(Array.isArray(d?.bookings) ? d.bookings : []);
        setDestinations(Array.isArray(d?.destinations) ? d.destinations : []);
        setBlogs(Array.isArray(d?.blogs) ? d.blogs : []);
        setFaqs(Array.isArray(d?.faqs) ? d.faqs : []);
        setUsers(Array.isArray(d?.users) ? d.users : []);
      }
    } catch {
      setDbConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (isAuthorizedAdmin) {
      loadAll();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthorizedAdmin, authLoading]);

  const q = globalSearch.trim().toLowerCase();

  const filteredPackages = useMemo(
    () =>
      packages.filter(
        (p) =>
          !q ||
          (p?.title ?? "").toLowerCase().includes(q) ||
          (p?.destinationName ?? "").toLowerCase().includes(q)
      ),
    [packages, q]
  );

  const handleBulkUpdate = async (
    entity: "enquiries" | "bookings" | "packages",
    ids: string[],
    patch: Record<string, unknown>
  ) => {
    const res = await fetch("/api/admin/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, ids, ...patch }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(`Updated ${d?.modified ?? ids.length} ${entity}`);
      loadAll(true);
    } else {
      showToast(d?.error || "Bulk update failed", "error");
    }
  };

  const handleDeleteEnquiry = (item: any) => {
    setConfirmDelete({
      label: `Enquiry ${item?.referenceCode || item?.title}`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/enquiries/${item._id}`, { method: "DELETE" });
        const d = await res.json().catch(() => ({}));
        if (res.ok) {
          showToast("Enquiry deleted");
          loadAll(true);
        } else {
          showToast(d?.error || "Admin privileges required to delete enquiries", "error");
        }
      },
    });
  };

  const handleDeleteBooking = (item: any) => {
    setConfirmDelete({
      label: `Booking ${item?.referenceCode || item?.title}`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/bookings/${item._id}`, { method: "DELETE" });
        const d = await res.json().catch(() => ({}));
        if (res.ok) {
          showToast("Booking deleted");
          loadAll(true);
        } else {
          showToast(d?.error || "Admin privileges required to delete bookings", "error");
        }
      },
    });
  };

  const handleDeleteUser = (u: any) => {
    setConfirmDelete({
      label: `User ${u?.email || u?.name}`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/users/${u._id}`, { method: "DELETE" });
        const d = await res.json().catch(() => ({}));
        if (res.ok) {
          showToast("User deleted");
          loadAll(true);
        } else {
          showToast(d?.error || "Could not delete user", "error");
        }
      },
    });
  };

  const handleQuickMoveStage = async (id: string, nextStatus: string) => {
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showToast(`Lead moved to ${nextStatus.toUpperCase()}`);
      loadAll();
    } else {
      showToast("Failed to move stage", "error");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...brandSettings, pricingConfig }),
      });
      if (res.ok) {
        setSettingsDirty(false);
        showToast("Settings & dynamic pricing rules saved to MongoDB!");
      } else {
        showToast("Failed to save settings", "error");
      }
    } catch {
      showToast("Network error saving settings", "error");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRefreshCache = async () => {
    const res = await fetch("/api/admin/cache/revalidate", { method: "POST" });
    if (res.ok) showToast("All site caches refreshed!");
    else showToast("Could not refresh cache", "error");
  };

  const syncPkgUrl = (slug: string | null) => {
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      if (slug) url.searchParams.set("pkg", slug);
      else url.searchParams.delete("pkg");
      window.history.replaceState({}, "", url.toString());
    } catch {}
  };

  const closePackageEditor = () => {
    setNewPkgOpen(false);
    try { window.localStorage.removeItem("nimo_pkg_editing_slug"); } catch {}
    syncPkgUrl(null);
  };

  const openCreatePackage = () => {
    setEditingPkgMode("create");
    setEditingPkgDraft(createEmptyPackageDraft());
    setPkgEditorKey((k) => k + 1);
    setNewPkgOpen(true);
    try { window.localStorage.removeItem("nimo_pkg_editing_slug"); } catch {}
    syncPkgUrl(null);
  };

  const openEditPackage = (pkg: any) => {
    setEditingPkgMode("edit");
    setEditingPkgDraft(normalizePackageToDraft(pkg));
    setPkgEditorKey((k) => k + 1);
    setNewPkgOpen(true);
    try { if (pkg?.slug) window.localStorage.setItem("nimo_pkg_editing_slug", String(pkg.slug)); } catch {}
    syncPkgUrl(pkg?.slug ? String(pkg.slug) : null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSavePackage = async (draft: FullPackageDraft) => {
    setSavingPkg(true);
    try {
      const isEdit = editingPkgMode === "edit" && Boolean(draft.slug);
      const url = isEdit ? `/api/packages/${draft.slug}` : "/api/packages";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        const savedData = await res.json().catch(() => ({}));
        const savedPkg = savedData?.package;
        const activeSavedSlug = savedPkg?.slug || draft?.slug;
        if (savedPkg) {
          setEditingPkgMode("edit");
          setEditingPkgDraft(normalizePackageToDraft(savedPkg));
        } else {
          setEditingPkgDraft(draft);
          if (!isEdit) setEditingPkgMode("edit");
        }
        try {
          if (activeSavedSlug) window.localStorage.setItem("nimo_pkg_editing_slug", String(activeSavedSlug));
        } catch {}
        showToast(isEdit ? "Package updated & cache refreshed!" : "Package created & cache refreshed!");
        loadAll(true);
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data?.error || "Sign in as Admin to save packages", "error");
      }
    } catch {
      showToast("Network error saving package", "error");
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePackage = async (slug: string) => {
    const res = await fetch(`/api/packages/${slug}`, { method: "DELETE" });
    if (res.ok) {
      try {
        if (window.localStorage.getItem("nimo_pkg_editing_slug") === slug) {
          window.localStorage.removeItem("nimo_pkg_editing_slug");
          setNewPkgOpen(false);
        }
      } catch {}
      showToast("Package deleted");
      loadAll();
    } else {
      showToast("Admin privileges required to delete packages", "error");
    }
  };

  const handleDuplicatePackage = async (pkg: any) => {
    const draft = normalizePackageToDraft(pkg);
    const cloned = {
      ...draft,
      title: `${draft.title} (Copy)`,
      slug: `${draft.slug}-copy-${Date.now().toString(36).slice(-4)}`,
      status: "draft" as const,
    };
    delete cloned._id;
    const res = await fetch("/api/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cloned),
    });
    if (res.ok) {
      showToast("Package duplicated as Draft!");
      loadAll();
    } else {
      showToast("Could not duplicate package", "error");
    }
  };

  const sendDrawerMessage = async (kind: "enquiry" | "booking") => {
    const target = kind === "enquiry" ? selectedEnq : selectedBk;
    if (!target?._id || !replyText.trim()) return;
    const url = kind === "enquiry" ? `/api/admin/enquiries/${target._id}` : `/api/admin/bookings/${target._id}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addMessage: replyText.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      const updated = kind === "enquiry" ? data.enquiry : data.booking;
      if (kind === "enquiry") setSelectedEnq(updated);
      else setSelectedBk(updated);
      setReplyText("");
      showToast("Reply sent to customer!");
      loadAll();
    } else {
      showToast("Could not send reply", "error");
    }
  };

  const sendDrawerNote = async (kind: "enquiry" | "booking") => {
    const target = kind === "enquiry" ? selectedEnq : selectedBk;
    if (!target?._id || !noteText.trim()) return;
    const url = kind === "enquiry" ? `/api/admin/enquiries/${target._id}` : `/api/admin/bookings/${target._id}`;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addNote: { content: noteText.trim(), visibility: noteVisibility } }),
    });
    if (res.ok) {
      const data = await res.json();
      const updated = kind === "enquiry" ? data.enquiry : data.booking;
      if (kind === "enquiry") setSelectedEnq(updated);
      else setSelectedBk(updated);
      setNoteText("");
      showToast(`${noteVisibility === "internal" ? "Internal" : "Shared"} note saved!`);
      loadAll();
    } else {
      showToast("Could not save note", "error");
    }
  };

  const handleUpdateUserRole = async (id: string, role: string) => {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      showToast(`Role updated to ${role.toUpperCase()}`);
      loadAll();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data?.error || "Only Admin can change roles", "error");
    }
  };

  const handleSaveEnquiry = async () => {
    if (!selectedEnq?._id) return;
    const res = await fetch(`/api/admin/enquiries/${selectedEnq._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: selectedEnq.status,
        quotedPriceBase: Number(selectedEnq.quotedPriceBase) || 0,
        assignedAgentName: selectedEnq.assignedAgentName,
      }),
    });
    if (res.ok) {
      showToast("Enquiry updated!");
      setSelectedEnq(null);
      loadAll();
    } else {
      showToast("Failed to update enquiry", "error");
    }
  };

  const handleConvertEnquiry = async (id: string) => {
    const res = await fetch(`/api/admin/enquiries/${id}/convert`, { method: "POST" });
    if (res.ok) {
      showToast("Enquiry converted to Booking!");
      setSelectedEnq(null);
      loadAll();
    } else {
      showToast("Conversion failed", "error");
    }
  };

  const handleSaveBooking = async () => {
    if (!selectedBk?._id) return;
    const res = await fetch(`/api/admin/bookings/${selectedBk._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: selectedBk.status,
        paymentStatus: selectedBk.paymentStatus,
        paidAmountBase: Number(selectedBk.paidAmountBase) || 0,
        assignedAgentName: selectedBk.assignedAgentName,
        flights: Array.isArray(selectedBk.flights) ? selectedBk.flights : [],
        transfers: Array.isArray(selectedBk.transfers) ? selectedBk.transfers : [],
        visaItems: Array.isArray(selectedBk.visaItems) ? selectedBk.visaItems : [],
        insuranceItems: Array.isArray(selectedBk.insuranceItems) ? selectedBk.insuranceItems : [],
      }),
    });
    if (res.ok) {
      showToast("Booking operations updated!");
      setSelectedBk(null);
      loadAll();
    } else {
      showToast("Failed to update booking", "error");
    }
  };

  const rawNavGroups = useMemo<
    Record<
      SidebarGroupId,
      { label: string; items: { id: AdminSection; label: string; icon: any; badge?: number }[] }
    >
  >(
    () => ({
      overview: {
        label: "Overview",
        items: [{ id: "dashboard", label: "Command Center", icon: faGaugeHigh }],
      },
      sales: {
        label: "Sales & Operations",
        items: [
          {
            id: "enquiries",
            label: "Enquiries & CRM",
            icon: faCommentDots,
            badge: Number(stats?.pendingEnquiries) || 0,
          },
          {
            id: "bookings",
            label: "Bookings & Ops",
            icon: faBriefcase,
            badge: Number(stats?.unpaidBookings) || 0,
          },
          {
            id: "advisor",
            label: "AI Conversations",
            icon: faWandMagicSparkles,
          },
        ],
      },
      catalog: {
        label: "Catalog & Inventory",
        items: [
          { id: "destinations", label: "Destinations", icon: faGlobe },
          { id: "packages", label: "Packages", icon: faBox },
          { id: "catalog", label: "Planner Catalog", icon: faHotel },
        ],
      },
      content: {
        label: "Website & Content",
        items: [
          { id: "pages", label: "Pages & SEO", icon: faLayerGroup },
          { id: "layout", label: "Header & Footer", icon: faWindowMaximize },
          { id: "media", label: "Media Library", icon: faImages },
          { id: "cms", label: "Blogs & FAQs", icon: faFileLines },
          { id: "instagram", label: "Instagram Feed", icon: faInstagram },
          { id: "reviews", label: "Reviews & Stories", icon: faStar },
        ],
      },
      admin: {
        label: "Administration",
        items: [
          { id: "users", label: "Users & Agents", icon: faUsers },
          { id: "settings", label: "Settings & Cache", icon: faGear },
        ],
      },
    }),
    [stats?.pendingEnquiries, stats?.unpaidBookings]
  );

  const navGroups = useMemo(() => {
    return adminLayout.sidebarGroups.map((gid) => {
      const grp = rawNavGroups[gid];
      const order = adminLayout.sidebarItemOrder[gid] ?? [];
      const itemMap = new Map(grp.items.map((it) => [it.id, it]));
      const ordered = [
        ...order.map((id) => itemMap.get(id as AdminSection)).filter(Boolean),
        ...grp.items.filter((it) => !order.includes(it.id)),
      ] as typeof grp.items;
      return { label: grp.label, items: ordered };
    });
  }, [rawNavGroups, adminLayout.sidebarGroups, adminLayout.sidebarItemOrder]);

  const navItemLabels = useMemo(() => {
    const out: Record<string, string> = {};
    for (const grp of Object.values(rawNavGroups)) {
      for (const it of grp.items) out[it.id] = it.label;
    }
    return out;
  }, [rawNavGroups]);

  const navItems = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);

  const totalPipeline = useMemo(
    () =>
      Math.max(
        1,
        (pipeline.pending ?? 0) + (pipeline.quoted ?? 0) + (pipeline.approved ?? 0) + (pipeline.converted ?? 0)
      ),
    [pipeline]
  );

  const maxDestPkg = useMemo(
    () => Math.max(1, ...destBreakdown.map((d) => Number(d?.packages) || 1)),
    [destBreakdown]
  );

  // Memoized Export Column Schemas
  const enquiryColumns = useMemo<ExportColumn<any>[]>(
    () => [
      { header: "Ref Code", key: "referenceCode" },
      { header: "Customer Name", key: "customerName" },
      { header: "Email", key: "customerEmail" },
      { header: "Phone", key: "customerPhone" },
      { header: "Source", getValue: (r) => String(r?.source ?? "").replace(/_/g, " ") },
      { header: "Trip Title", key: "title" },
      { header: "Route / Dest", getValue: (r) => r?.routeSummary || r?.destination || "" },
      { header: "Dates", getValue: (r) => `${r?.startDate || "Flexible"} to ${r?.endDate || "Flexible"}` },
      { header: "Adults", getValue: (r) => Number(r?.pax?.adults) || 0 },
      { header: `Quote (${currency})`, getValue: (r) => formatMoneyForExport(Number(r?.quotedPriceBase) || 0, currency) },
      { header: "Agent", key: "assignedAgentName" },
      { header: "Status", key: "status" },
    ],
    [currency]
  );

  const bookingColumns = useMemo<ExportColumn<any>[]>(
    () => [
      { header: "Ref Code", key: "referenceCode" },
      { header: "Customer Name", key: "customerName" },
      { header: "Email", key: "customerEmail" },
      { header: "Phone", key: "customerPhone" },
      { header: "Package", key: "title" },
      { header: "Travel Dates", getValue: (r) => `${r?.startDate || "TBD"} to ${r?.endDate || "TBD"}` },
      { header: `Total (${currency})`, getValue: (r) => formatMoneyForExport(Number(r?.totalPriceBase) || 0, currency) },
      { header: `Collected (${currency})`, getValue: (r) => formatMoneyForExport(Number(r?.paidAmountBase) || 0, currency) },
      {
        header: `Balance Due (${currency})`,
        getValue: (r) =>
          formatMoneyForExport(
            Math.max(0, (Number(r?.totalPriceBase) || 0) - (Number(r?.paidAmountBase) || 0)),
            currency
          ),
      },
      { header: "Payment Status", key: "paymentStatus" },
      { header: "Trip Status", key: "status" },
      { header: "Agent", key: "assignedAgentName" },
    ],
    [currency]
  );

  const packageColumns = useMemo<ExportColumn<any>[]>(
    () => [
      { header: "Title", key: "title" },
      { header: "Destination", key: "destinationName" },
      { header: "Duration", getValue: (r) => `${Number(r?.nights) || 0}N/${Number(r?.days) || 0}D` },
      { header: "Type", key: "packageType" },
      { header: "Stars", getValue: (r) => `${Number(r?.hotelStarCategory) || 4} Star` },
      { header: "Rating", getValue: (r) => Number(r?.ratingAvg) || 0 },
      { header: `Price (${currency})`, getValue: (r) => formatMoneyForExport(Number(r?.basePricePerPerson) || 0, currency) },
      { header: `Original (${currency})`, getValue: (r) => formatMoneyForExport(Number(r?.originalPricePerPerson) || 0, currency) },
      { header: "Status", key: "status" },
    ],
    [currency]
  );

  const destinationColumns = useMemo<ExportColumn<any>[]>(
    () => [
      { header: "Name", key: "name" },
      { header: "Country", key: "country" },
      { header: "Region", key: "region" },
      { header: "Tour Count", getValue: (r) => Number(r?.tourCount) || 0 },
      { header: "Trending", key: "isTrending" },
      { header: "Featured", key: "isFeatured" },
    ],
    []
  );

  const userColumns = useMemo<ExportColumn<any>[]>(
    () => [
      { header: "Name", key: "name" },
      { header: "Email", key: "email" },
      { header: "Phone", key: "phone" },
      { header: "Role", key: "role" },
      { header: "Currency", key: "preferredCurrency" },
    ],
    []
  );

  const runExport = async (key: string, fn: () => Promise<void>, label: string) => {
    setExporting(key);
    try {
      await fn();
      showToast(`${label} downloaded!`);
    } catch {
      showToast(`Failed to export ${label}`, "error");
    } finally {
      setExporting(null);
    }
  };

  const renderExportButtons = (
    excelKey: string,
    pdfKey: string,
    onExcel: () => Promise<void>,
    onPdf: () => Promise<void>
  ) => (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={exporting !== null}
        onClick={() => runExport(excelKey, onExcel, "Excel report")}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:opacity-50"
      >
        <FontAwesomeIcon icon={faFileExcel} className="h-3.5 w-3.5" aria-hidden="true" />
        {exporting === excelKey ? "Exporting..." : "Export Excel"}
      </button>
      <button
        type="button"
        disabled={exporting !== null}
        onClick={() => runExport(pdfKey, onPdf, "PDF report")}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
      >
        <FontAwesomeIcon icon={faFilePdf} className="h-3.5 w-3.5" aria-hidden="true" />
        {exporting === pdfKey ? "Exporting..." : "Export PDF"}
      </button>
    </div>
  );

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between border-b border-navy-border px-4 py-3.5">
        <div className="flex items-center gap-2">
          <img
            src="/svg/figma/logo_mark.svg"
            alt="NIMO-Travels"
            className="h-6 w-auto brightness-0 invert"
          />
          <div>
            <p className="text-[15px] font-extrabold leading-tight">
              NIMO-<span className="text-primary">Travels</span>
            </p>
            <p className="text-[9px] uppercase tracking-wider text-white/45">Operations Hub</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="rounded-lg p-1 text-white/70 hover:text-white lg:hidden"
        >
          <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto px-2.5 py-2.5 text-[13px] font-medium" aria-label="Admin navigation">
        {navGroups.map((group) => {
          const isCollapsed = Boolean(collapsedGroups[group.label]) && group.items.every((it) => it.id !== section);
          const groupBadge = group.items.reduce((s, it) => s + (Number(it.badge) || 0), 0);
          return (
            <div key={group.label} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleSidebarGroup(group.label)}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-white/40 transition hover:text-white/70"
              >
                <span className="flex items-center gap-1.5">
                  {group.label}
                  {isCollapsed && groupBadge > 0 && (
                    <span className="rounded-full bg-primary/90 px-1.5 py-0 text-[9px] text-white">
                      {groupBadge}
                    </span>
                  )}
                </span>
                <FontAwesomeIcon
                  icon={faChevronDown}
                  className={`h-2 w-2 transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                  aria-hidden="true"
                />
              </button>
              {!isCollapsed &&
                group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-1.5 text-left transition lg:min-h-[33px] ${
                      section === item.id
                        ? "bg-primary font-semibold text-white shadow-sm"
                        : "text-white/75 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <FontAwesomeIcon icon={item.icon} className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {(item.badge ?? 0) > 0 && (
                      <span
                        className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          section === item.id ? "bg-white/25 text-white" : "bg-primary text-white"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
            </div>
          );
        })}
      </nav>

      {/* Compact 2-button Footer (Profile & full menu also in top-right bar) */}
      <div className="grid grid-cols-2 gap-1.5 border-t border-navy-border p-2.5">
        <Link
          href="/"
          className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-white/5 px-2.5 text-[11px] font-semibold text-white/85 transition hover:bg-white/10 lg:min-h-[34px]"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" aria-hidden="true" />
          Storefront
        </Link>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => setLogoutModalOpen(true)}
          className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-rose-400/25 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/20 hover:text-white disabled:opacity-60 lg:min-h-[34px]"
        >
          <FontAwesomeIcon icon={faRightFromBracket} className="h-3 w-3" aria-hidden="true" />
          Logout
        </button>
      </div>
    </>
  );

  // Wait for /api/auth/me before showing Login Gate (prevents flash on reload)
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f5fa] p-6">
        <div className="card-vt w-full max-w-md">
          <TravelLoader
            label="Restoring Admin Session..."
            sublabel="Opening the exact workspace where you left off"
          />
        </div>
      </div>
    );
  }

  // Branded P0 Admin Login Gate
  if (!isAuthorizedAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-navy via-navy-soft to-[#1d2548] p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-peach text-primary">
            <FontAwesomeIcon icon={faLock} className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-navy">
            NIMO-<span className="text-primary">Travels</span> Admin
          </h1>
          <p className="mt-2 text-xs text-muted">
            {user
              ? `Signed in as ${user.email} (${user.role}). Admin or Travel Agent privileges are required.`
              : "Please sign in with an Admin or Travel Agent account to access the Operations Console."}
          </p>
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="btn-primary w-full py-3 text-sm"
            >
              Sign In to Admin Panel
            </button>
            <Link href="/" className="btn-outline block w-full py-2.5 text-xs">
              ← Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f3f5fa] text-navy">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col bg-navy text-white lg:flex">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 flex h-full w-64 flex-col bg-navy text-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Global Command Bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e7f0] bg-white px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-[#e3e6ee] p-2 text-navy lg:hidden"
            >
              <FontAwesomeIcon icon={faBars} className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="relative hidden sm:block">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search client, ref ID, package..."
                className="w-56 rounded-full border border-[#e3e6ee] bg-[#f8f9fc] py-2 pl-9 pr-14 text-xs outline-none focus:border-primary focus:bg-white md:w-72"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open command palette"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full border border-[#e3e6ee] bg-white px-2 py-0.5 text-[10px] font-bold text-muted hover:border-primary hover:text-primary"
              >
                Ctrl+K
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefreshCache}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 py-1.5 text-[11px] font-bold text-navy transition hover:border-primary hover:text-primary"
            >
              <FontAwesomeIcon icon={faRotate} className="h-3 w-3" aria-hidden="true" />
              Refresh Cache
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${
                dbConnected ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              <FontAwesomeIcon icon={faDatabase} className="h-3 w-3" aria-hidden="true" />
              {dbConnected === null ? "Checking..." : dbConnected ? "Atlas Live" : "Offline"}
            </span>

            {user && (
              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((s) => !s)}
                  aria-haspopup="menu"
                  aria-expanded={profileMenuOpen}
                  className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border bg-white py-1 pl-1.5 pr-3 text-xs font-bold text-navy transition ${
                    profileMenuOpen
                      ? "border-primary/60 shadow-sm"
                      : "border-[#e3e6ee] hover:border-primary/40"
                  }`}
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name || "User profile"}
                      className="h-7 w-7 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-peach text-primary">
                      <FontAwesomeIcon icon={faCircleUser} className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}
                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {user.name || "Admin"}
                  </span>
                  <FontAwesomeIcon
                    icon={faChevronDown}
                    className={`h-2.5 w-2.5 text-muted transition-transform ${
                      profileMenuOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-[#eceef4] bg-white p-1.5 shadow-[0_18px_45px_-12px_rgba(11,16,38,0.22)]"
                  >
                    <div className="border-b border-[#f0f2f7] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-extrabold text-navy">
                          {user.name || "Admin"}
                        </p>
                        <span className="rounded-full bg-peach px-2 py-0.5 text-[9px] font-bold uppercase text-primary">
                          {user.role}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-muted">{user.email}</p>
                    </div>

                    <div className="space-y-0.5 p-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setSection("profile");
                        }}
                        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-xs font-semibold text-navy transition hover:bg-[#f5f6fb]"
                      >
                        <FontAwesomeIcon icon={faCircleUser} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        User Profile
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setCustomizeOpen(true);
                        }}
                        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-xs font-semibold text-navy transition hover:bg-[#f5f6fb]"
                      >
                        <FontAwesomeIcon icon={faLayerGroup} className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        Customize Layout
                      </button>
                      <Link
                        href="/"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex min-h-[38px] items-center gap-2.5 rounded-xl px-2.5 text-xs font-semibold text-navy transition hover:bg-[#f5f6fb]"
                      >
                        <FontAwesomeIcon icon={faArrowLeft} className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        Back to Storefront
                      </Link>
                    </div>

                    <div className="border-t border-[#f0f2f7] p-1">
                      <button
                        type="button"
                        role="menuitem"
                        disabled={loggingOut}
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setLogoutModalOpen(true);
                        }}
                        className="flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                      >
                        <FontAwesomeIcon icon={faRightFromBracket} className="h-3.5 w-3.5" aria-hidden="true" />
                        {loggingOut ? "Signing out..." : "Logout"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Body Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="card-vt">
              <TravelLoader
                label="Preparing Operations Console..."
                sublabel="Syncing bookings, enquiries & live catalog"
              />
            </div>
          ) : (
            <>
              {/* ========== DASHBOARD / COMMAND CENTER ========== */}
              {section === "dashboard" && (
                <DashboardPanel
                  stats={stats}
                  integrations={integrations}
                  pipeline={pipeline}
                  totalPipeline={totalPipeline}
                  destBreakdown={destBreakdown}
                  maxDestPkg={maxDestPkg}
                  bookings={bookings}
                  enquiries={enquiries}
                  currency={currency}
                  exportControls={renderExportButtons(
                    "dash-xlsx",
                    "dash-pdf",
                    () =>
                      exportWorkbookExcel({
                        fileName: "operations-summary",
                        sheets: [
                          { sheetName: "Bookings", columns: bookingColumns, rows: bookings },
                          { sheetName: "Enquiries", columns: enquiryColumns, rows: enquiries },
                          { sheetName: "Packages", columns: packageColumns, rows: packages },
                          { sheetName: "Destinations", columns: destinationColumns, rows: destinations },
                          { sheetName: "Users", columns: userColumns, rows: users },
                        ],
                      }),
                    () =>
                      exportToPdf({
                        title: "Operations Summary — Bookings & Revenue",
                        subtitle: `TTV: ${formatMoneyForExport(Number(stats?.revenue) || 0, currency)} | Conversion: ${Number(stats?.conversionRate) || 0}%`,
                        fileName: "operations-summary",
                        columns: bookingColumns,
                        rows: bookings,
                      })
                  )}
                  onNavigate={(target, opts) => {
                    setSection(target);
                    if (opts?.enqStatus) setEnqFilter(opts.enqStatus);
                    if (opts?.bkStatus) setBkFilter(opts.bkStatus);
                    if (opts?.searchQuery !== undefined) setGlobalSearch(opts.searchQuery);
                    if (opts?.settingsTab) setRequestedSettingsTab(opts.settingsTab);
                  }}
                  onNewPackage={() => {
                    setSection("packages");
                    openCreatePackage();
                  }}
                  onSelectBooking={(b) => setSelectedBk({ ...b })}
                  onSelectEnquiry={(e) => setSelectedEnq({ ...e })}
                  onQuickCreate={(kind) => setQuickCreateKind(kind)}
                  onRefresh={() => loadAll(true)}
                  layoutConfig={adminLayout}
                  onOpenCustomize={() => setCustomizeOpen(true)}
                />
              )}

              {/* ========== ENQUIRIES & CRM (TABLE + KANBAN) ========== */}
              {section === "enquiries" && (
                <EnquiriesPanel
                  enquiries={enquiries}
                  globalSearch={globalSearch}
                  currency={currency}
                  enqFilter={enqFilter}
                  setEnqFilter={setEnqFilter}
                  exportControls={(rows) =>
                    renderExportButtons(
                      "enq-xlsx",
                      "enq-pdf",
                      () =>
                        exportToExcel({
                          fileName: "enquiries",
                          sheetName: "Enquiries",
                          columns: enquiryColumns,
                          rows,
                        }),
                      () =>
                        exportToPdf({
                          title: "Enquiries & Lead CRM Report",
                          subtitle: `Filter: ${enqFilter.toUpperCase()}`,
                          fileName: "enquiries",
                          columns: enquiryColumns,
                          rows,
                        })
                    )
                  }
                  onSelectEnquiry={(item) => setSelectedEnq(item)}
                  onQuickMoveStage={handleQuickMoveStage}
                  onCreateNew={() => setQuickCreateKind("enquiry")}
                  onBulkUpdate={(ids, patch) => handleBulkUpdate("enquiries", ids, patch)}
                  onDelete={user?.role === "admin" ? handleDeleteEnquiry : undefined}
                />
              )}

              {/* ========== BOOKINGS & OPERATIONS ========== */}
              {section === "bookings" && (
                <BookingsPanel
                  bookings={bookings}
                  globalSearch={globalSearch}
                  currency={currency}
                  bkFilter={bkFilter}
                  setBkFilter={setBkFilter}
                  exportControls={(rows) =>
                    renderExportButtons(
                      "bk-xlsx",
                      "bk-pdf",
                      () =>
                        exportToExcel({
                          fileName: "bookings",
                          sheetName: "Bookings",
                          columns: bookingColumns,
                          rows,
                        }),
                      () =>
                        exportToPdf({
                          title: "Bookings & Operations Report",
                          subtitle: `Filter: ${bkFilter.toUpperCase()}`,
                          fileName: "bookings",
                          columns: bookingColumns,
                          rows,
                        })
                    )
                  }
                  onSelectBooking={(b) => setSelectedBk(b)}
                  onCreateNew={() => setQuickCreateKind("booking")}
                  onBulkUpdate={(ids, patch) => handleBulkUpdate("bookings", ids, patch)}
                  onDelete={user?.role === "admin" ? handleDeleteBooking : undefined}
                />
              )}

              {/* ========== PACKAGES ========== */}
              {section === "packages" && (
                <PackagesPanel
                  packages={filteredPackages}
                  currency={currency}
                  editorOpen={newPkgOpen}
                  editorKey={pkgEditorKey}
                  editorMode={editingPkgMode}
                  editorDraft={editingPkgDraft}
                  saving={savingPkg}
                  exportControls={renderExportButtons(
                    "pkg-xlsx",
                    "pkg-pdf",
                    () =>
                      exportToExcel({
                        fileName: "packages",
                        sheetName: "Packages",
                        columns: packageColumns,
                        rows: filteredPackages,
                      }),
                    () =>
                      exportToPdf({
                        title: "Holiday Packages Catalog",
                        fileName: "packages",
                        columns: packageColumns,
                        rows: filteredPackages,
                      })
                  )}
                  onToggleCreate={() => (newPkgOpen ? closePackageEditor() : openCreatePackage())}
                  onSave={handleSavePackage}
                  onCancel={closePackageEditor}
                  onEdit={openEditPackage}
                  onDuplicate={handleDuplicatePackage}
                  onDelete={(p) =>
                    setConfirmDelete({
                      label: `package "${p.title}"`,
                      onConfirm: () => handleDeletePackage(p.slug),
                    })
                  }
                  onBulkUpdate={(ids, patch) => handleBulkUpdate("packages", ids, patch)}
                />
              )}

              {/* ========== PLANNER CATALOG (HOTELS, ACTIVITIES, TRANSFERS) ========== */}
              {section === "catalog" && (
                <CatalogPanel
                  currency={currency}
                  showToast={showToast}
                  onRequestDelete={(label, onConfirm) => setConfirmDelete({ label, onConfirm })}
                />
              )}

              {/* ========== PAGES & SEO BUILDER ========== */}
              {section === "pages" && (
                <PageBuilderPanel
                  showToast={showToast}
                  onRequestConfirm={(label, onConfirm) => setConfirmDelete({ label, onConfirm })}
                />
              )}

              {/* ========== HEADER & FOOTER BUILDER ========== */}
              {section === "layout" && (
                <HeaderFooterPanel showToast={showToast} />
              )}

              {/* ========== DESTINATIONS ========== */}
              {section === "destinations" && (
                <DestinationsPanel
                  destinations={destinations}
                  exportControls={renderExportButtons(
                    "dest-xlsx",
                    "dest-pdf",
                    () =>
                      exportToExcel({
                        fileName: "destinations",
                        sheetName: "Destinations",
                        columns: destinationColumns,
                        rows: destinations,
                      }),
                    () =>
                      exportToPdf({
                        title: "Destinations Directory",
                        fileName: "destinations",
                        columns: destinationColumns,
                        rows: destinations,
                        orientation: "portrait",
                      })
                  )}
                  showToast={showToast}
                  onRefresh={loadAll}
                  onRequestDelete={(label, onConfirm) => setConfirmDelete({ label, onConfirm })}
                />
              )}

              {/* ========== CMS (BLOGS & FAQS) ========== */}
              {section === "cms" && (
                <CmsPanel
                  blogs={blogs}
                  faqs={faqs}
                  showToast={showToast}
                  onRefresh={loadAll}
                  onRequestDelete={(label, onConfirm) => setConfirmDelete({ label, onConfirm })}
                />
              )}

              {/* ========== MEDIA LIBRARY ========== */}
              {section === "media" && (
                <MediaLibraryPanel
                  showToast={showToast}
                  onRequestDelete={({ label, onConfirm }) => setConfirmDelete({ label, onConfirm })}
                />
              )}

              {/* ========== INSTAGRAM FEED (HYBRID) ========== */}
              {section === "advisor" && (
                <AdvisorLogsPanel
                  showToast={showToast}
                  onRequestDelete={(label, onConfirm) => setConfirmDelete({ label, onConfirm })}
                />
              )}

              {section === "instagram" && (
                <InstagramPanel
                  showToast={showToast}
                  onRequestDelete={(label, onConfirm) => setConfirmDelete({ label, onConfirm })}
                  onOpenSettings={() => {
                    try {
                      window.localStorage.setItem("nimo_settings_tab", "integrations");
                      const url = new URL(window.location.href);
                      url.searchParams.set("tab", "settings");
                      url.searchParams.set("settings", "integrations");
                      window.history.replaceState({}, "", url.toString());
                    } catch {}
                    setSectionState("settings");
                  }}
                />
              )}

              {/* ========== REVIEWS & TESTIMONIALS ========== */}
              {section === "reviews" && (
                <ReviewsPanel
                  showToast={showToast}
                  onRequestDelete={(label, onConfirm) => setConfirmDelete({ label, onConfirm })}
                />
              )}

              {/* ========== USERS & AGENTS ========== */}
              {section === "users" && (
                <UsersPanel
                  users={users}
                  currentUserId={user?.id}
                  isAdmin={user?.role === "admin"}
                  exportControls={renderExportButtons(
                    "usr-xlsx",
                    "usr-pdf",
                    () =>
                      exportToExcel({
                        fileName: "users",
                        sheetName: "Users",
                        columns: userColumns,
                        rows: users,
                      }),
                    () =>
                      exportToPdf({
                        title: "Users & Travel Agents Directory",
                        fileName: "users",
                        columns: userColumns,
                        rows: users,
                        orientation: "portrait",
                      })
                  )}
                  onUpdateRole={handleUpdateUserRole}
                  onDeleteUser={handleDeleteUser}
                />
              )}

              {/* ========== ADMIN USER PROFILE ========== */}
              {section === "profile" && (
                <AdminProfilePanel showToast={showToast} />
              )}

              {/* ========== SETTINGS, DYNAMIC PRICING & CACHE ========== */}
              {section === "settings" && (
                <SettingsPanel
                  brandSettings={brandSettings}
                  setBrandSettings={setBrandSettings}
                  settingsDirty={settingsDirty}
                  setSettingsDirty={setSettingsDirty}
                  pricingConfig={pricingConfig}
                  setPricingConfig={setPricingConfig}
                  currency={currency}
                  savingSettings={savingSettings}
                  onSave={handleSaveSettings}
                  onRefreshCache={handleRefreshCache}
                  showToast={showToast}
                  onOpenInstagram={() => setSection("instagram")}
                  requestedTab={requestedSettingsTab}
                  onRequestedTabHandled={() => setRequestedSettingsTab(null)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* ========== SLIDE-OVER DRAWER: ENQUIRY CRM & FULL DETAILS ========== */}
      {selectedEnq && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={() => setSelectedEnq(null)}>
          <div
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-navy px-6 py-4 text-white">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-bold text-primary">{selectedEnq.referenceCode}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${ENQUIRY_STATUS_STYLE[selectedEnq.status] || ENQUIRY_STATUS_STYLE.pending}`}>
                    {selectedEnq.status}
                  </span>
                  {selectedEnq.source && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/80">
                      {String(selectedEnq.source).replace(/_/g, " ")}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-base font-bold">Enquiry Details &amp; CRM</h3>
              </div>
              <button type="button" onClick={() => setSelectedEnq(null)} aria-label="Close drawer" className="rounded-full p-1 hover:bg-white/10">
                <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-sm">
              {/* Trip Summary Card */}
              <div className="overflow-hidden rounded-2xl border border-[#eceef4]">
                {selectedEnq.coverImage && (
                  <img
                    src={selectedEnq.coverImage}
                    alt={selectedEnq.title || "Enquiry"}
                    className="h-32 w-full object-cover"
                  />
                )}
                <div className="p-4">
                  <p className="text-base font-extrabold text-navy">{selectedEnq.title || "Untitled Enquiry"}</p>
                  {(selectedEnq.subtitle || selectedEnq.routeSummary || selectedEnq.destination) && (
                    <p className="mt-0.5 text-xs text-muted">
                      {selectedEnq.subtitle || selectedEnq.routeSummary || selectedEnq.destination}
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-medium text-gray-600">
                    <span>
                      <FontAwesomeIcon icon={faCalendarDays} className="mr-1 h-3 w-3 text-primary" aria-hidden="true" />
                      {selectedEnq.startDate || "Flexible"} → {selectedEnq.endDate || "Flexible"} ({selectedEnq.nights ?? 4}N/{selectedEnq.days ?? 5}D)
                    </span>
                    <span>
                      <FontAwesomeIcon icon={faUsers} className="mr-1 h-3 w-3 text-primary" aria-hidden="true" />
                      {selectedEnq.pax?.adults ?? 2} Adults
                      {(selectedEnq.pax?.children ?? 0) > 0 ? `, ${selectedEnq.pax.children} Child` : ""}
                      {(selectedEnq.pax?.infants ?? 0) > 0 ? `, ${selectedEnq.pax.infants} Infant` : ""}
                      {(selectedEnq.pax?.seniorCitizens ?? 0) > 0 ? `, ${selectedEnq.pax.seniorCitizens} Senior` : ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Customer Information */}
              <div className="rounded-2xl border border-[#eceef4] bg-[#f8f9fc] p-4 text-xs">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-muted">Customer Information</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Full Name</p>
                    <p className="mt-0.5 text-sm font-bold text-navy">{selectedEnq.customerName || "Guest"}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Email</p>
                    <a href={`mailto:${selectedEnq.customerEmail || ""}`} className="mt-0.5 block truncate font-medium text-blue-600 hover:underline">
                      {selectedEnq.customerEmail || "No email"}
                    </a>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Phone</p>
                    {selectedEnq.customerPhone ? (
                      <a href={`tel:${selectedEnq.customerPhone}`} className="mt-0.5 block font-medium text-primary hover:underline">
                        {selectedEnq.customerPhone}
                      </a>
                    ) : (
                      <span className="mt-0.5 block text-muted">No phone provided</span>
                    )}
                  </div>
                </div>

                {/* Quick Contact Actions: Call | Email | WhatsApp Client */}
                <div className="mt-3.5 flex flex-wrap gap-2 border-t border-[#e6e9f2] pt-3">
                  {selectedEnq.customerPhone && (
                    <a
                      href={`tel:${String(selectedEnq.customerPhone).replace(/\s+/g, "")}`}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 text-[11px] font-bold text-navy hover:border-primary hover:text-primary"
                    >
                      <FontAwesomeIcon icon={faPhone} className="h-3 w-3" aria-hidden="true" />
                      Call
                    </a>
                  )}
                  {selectedEnq.customerEmail && (
                    <a
                      href={`mailto:${selectedEnq.customerEmail}?subject=${encodeURIComponent(
                        `Regarding your NIMO-Travels enquiry ${selectedEnq.referenceCode || ""}`
                      )}`}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 text-[11px] font-bold text-navy hover:border-blue-400 hover:text-blue-700"
                    >
                      <FontAwesomeIcon icon={faEnvelope} className="h-3 w-3" aria-hidden="true" />
                      Email
                    </a>
                  )}
                  {(() => {
                    const waHref = buildWhatsAppUrl(
                      selectedEnq.customerPhone,
                      formatClientWhatsAppMessage({
                        customerName: selectedEnq.customerName,
                        kind: "enquiry",
                        referenceCode: selectedEnq.referenceCode,
                        title: selectedEnq.title,
                        status: selectedEnq.status,
                      })
                    );
                    if (!waHref) return null;
                    return (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#16a34a] px-3.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#15803d]"
                      >
                        <FontAwesomeIcon icon={faWhatsapp} className="h-3.5 w-3.5" aria-hidden="true" />
                        WhatsApp Client
                      </a>
                    );
                  })()}
                </div>
              </div>

              {/* Message / Requirements */}
              <div className="rounded-2xl border border-primary/20 bg-peach/45 p-4">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-primary">Customer Message &amp; Requirements</p>
                <p className="text-xs leading-relaxed text-gray-800">
                  {selectedEnq.message || "No additional notes or preferences submitted."}
                </p>
              </div>

              {/* Quote & Sub-item Snapshot */}
              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="rounded-xl border border-[#eceef4] p-3">
                  <p className="text-sm font-extrabold text-primary">
                    {formatPrice(Number(selectedEnq.quotedPriceBase) || 0, currency)}
                  </p>
                  <p className="text-[10px] text-muted">Total Quote</p>
                </div>
                <div className="rounded-xl border border-[#eceef4] p-3">
                  <p className="text-sm font-extrabold text-navy">
                    {(selectedEnq.travellers ?? []).length}
                  </p>
                  <p className="text-[10px] text-muted">Travellers</p>
                </div>
                <div className="rounded-xl border border-[#eceef4] p-3">
                  <p className="text-sm font-extrabold text-navy">
                    {(selectedEnq.communication ?? []).length}
                  </p>
                  <p className="text-[10px] text-muted">Messages</p>
                </div>
              </div>

              {/* Communication Thread & Live Reply Composer */}
              <div className="space-y-2.5 border-t border-[#eceef4] pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Customer Communication</p>
                <div className="max-h-40 space-y-2 overflow-y-auto rounded-xl bg-[#f8f9fc] p-3">
                  {(selectedEnq.communication ?? []).length === 0 ? (
                    <p className="text-xs italic text-muted">No messages yet.</p>
                  ) : (
                    selectedEnq.communication.map((m: any, i: number) => (
                      <div key={i} className="rounded-xl border border-[#eceef4] bg-white p-2.5 text-xs">
                        <div className="flex justify-between text-[10px] text-muted">
                          <strong className="text-navy">{m?.senderName ?? "Agent"} ({m?.senderRole})</strong>
                          <span>{m?.createdAt ?? ""}</span>
                        </div>
                        <p className="mt-1 text-gray-700">{m?.message ?? ""}</p>
                      </div>
                    ))
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendDrawerMessage("enquiry")}
                    placeholder="Reply to customer..."
                    className="flex-1 rounded-full border border-[#e3e6ee] px-3.5 py-2 text-xs outline-none focus:border-primary"
                  />
                  <button type="button" onClick={() => sendDrawerMessage("enquiry")} aria-label="Send reply" className="btn-primary px-4 py-2 text-xs">
                    <FontAwesomeIcon icon={faPaperPlane} className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add agent note..."
                    className="min-w-[160px] flex-1 rounded-full border border-[#e3e6ee] px-3.5 py-1.5 text-xs outline-none focus:border-primary"
                  />
                  <select value={noteVisibility} onChange={(e) => setNoteVisibility(e.target.value as "shared" | "internal")} className="rounded-full border border-[#e3e6ee] bg-white px-2.5 py-1 text-[11px] font-semibold">
                    <option value="shared">Shared</option>
                    <option value="internal">Internal</option>
                  </select>
                  <button type="button" onClick={() => sendDrawerNote("enquiry")} className="rounded-full bg-navy px-3 py-1.5 text-[11px] font-bold text-white">
                    + Note
                  </button>
                </div>
              </div>

              {/* CRM Update Controls */}
              <div className="space-y-3 border-t border-[#eceef4] pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Update CRM &amp; Quote</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="enq-status" className="mb-1 block text-xs font-bold text-navy">Pipeline Stage</label>
                    <select id="enq-status" value={selectedEnq.status} onChange={(e) => setSelectedEnq({ ...selectedEnq, status: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2 text-sm outline-none focus:border-primary">
                      <option value="pending">Pending</option>
                      <option value="quoted">Quoted</option>
                      <option value="approved">Approved</option>
                      <option value="converted">Converted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="enq-quote" className="mb-1 block text-xs font-bold text-navy">Quoted Price (INR)</label>
                    <input id="enq-quote" type="number" min={0} value={selectedEnq.quotedPriceBase ?? 0} onChange={(e) => setSelectedEnq({ ...selectedEnq, quotedPriceBase: Number(e.target.value) || 0 })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
                  </div>
                </div>
                <div>
                  <label htmlFor="enq-agent" className="mb-1 block text-xs font-bold text-navy">Assigned Travel Agent</label>
                  <input id="enq-agent" value={selectedEnq.assignedAgentName ?? ""} onChange={(e) => setSelectedEnq({ ...selectedEnq, assignedAgentName: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
                </div>
              </div>

              {selectedEnq.status === "converted" && (
                <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5 text-xs font-semibold text-green-800">
                  <FontAwesomeIcon icon={faCircleCheck} className="h-4 w-4 text-green-600" aria-hidden="true" />
                  This enquiry has already been converted to a confirmed booking.
                </div>
              )}
            </div>

            <div className="space-y-2 border-t bg-[#f8f9fc] p-5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button type="button" onClick={handleSaveEnquiry} className="btn-primary w-full text-xs">
                  Save Enquiry Changes
                </button>
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={() =>
                    runExport(
                      "single-enq-pdf",
                      () =>
                        exportDetailPdf({
                          docTitle: "Enquiry Details Sheet",
                          referenceCode: selectedEnq.referenceCode || "ENQ",
                          statusLabel: selectedEnq.status,
                          fileName: `enquiry-${selectedEnq.referenceCode || "detail"}`,
                          sections: [
                            {
                              heading: "Trip Summary",
                              rows: [
                                ["Title", selectedEnq.title || "—"],
                                ["Route / Destination", selectedEnq.subtitle || selectedEnq.routeSummary || selectedEnq.destination || "—"],
                                ["Source", String(selectedEnq.source ?? "—").replace(/_/g, " ")],
                                ["Dates", `${selectedEnq.startDate || "Flexible"} to ${selectedEnq.endDate || "Flexible"}`],
                                ["Duration", `${selectedEnq.nights ?? 4}N / ${selectedEnq.days ?? 5}D`],
                                ["Travellers (Pax)", `${selectedEnq.pax?.adults ?? 2} Adults, ${selectedEnq.pax?.children ?? 0} Children, ${selectedEnq.pax?.infants ?? 0} Infants`],
                              ],
                            },
                            {
                              heading: "Customer Information",
                              rows: [
                                ["Full Name", selectedEnq.customerName || "Guest"],
                                ["Email", selectedEnq.customerEmail || "—"],
                                ["Phone", selectedEnq.customerPhone || "—"],
                              ],
                            },
                            {
                              heading: "CRM & Quote",
                              rows: [
                                ["Quoted Price", formatMoneyForExport(Number(selectedEnq.quotedPriceBase) || 0, currency)],
                                ["Assigned Agent", selectedEnq.assignedAgentName || "Unassigned"],
                                ["Message", selectedEnq.message || "—"],
                              ],
                            },
                          ],
                        }),
                      "Enquiry PDF"
                    )
                  }
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                >
                  <FontAwesomeIcon icon={faFilePdf} className="h-3.5 w-3.5" aria-hidden="true" />
                  {exporting === "single-enq-pdf" ? "Generating..." : "Download PDF"}
                </button>
              </div>
              {selectedEnq.status !== "converted" && selectedEnq._id && (
                <button type="button" onClick={() => handleConvertEnquiry(selectedEnq._id)} className="w-full rounded-full bg-navy py-2.5 text-xs font-bold text-white transition hover:bg-navy-soft">
                  Convert → Confirmed Booking
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========== SLIDE-OVER DRAWER: BOOKING OPS & FULL DETAILS ========== */}
      {selectedBk && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45" onClick={() => setSelectedBk(null)}>
          <div
            className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-navy px-6 py-4 text-white">
              <div>
                <p className="font-mono text-[10px] font-bold text-primary">{selectedBk.referenceCode}</p>
                <h3 className="text-base font-bold">Booking Details &amp; Operations</h3>
              </div>
              <button type="button" onClick={() => setSelectedBk(null)} aria-label="Close drawer" className="rounded-full p-1 hover:bg-white/10">
                <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-sm">
              {/* Header Card */}
              <div className="overflow-hidden rounded-2xl border border-[#eceef4]">
                <img
                  src={selectedBk.coverImage || "/images/figma/raw_20.png"}
                  alt={selectedBk.title || "Booking"}
                  className="h-36 w-full object-cover"
                />
                <div className="p-4">
                  <p className="text-base font-extrabold text-navy">{selectedBk.title}</p>
                  {selectedBk.routeSummary && (
                    <p className="mt-0.5 text-xs text-muted">{selectedBk.routeSummary}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium text-gray-600">
                    <span>
                      <FontAwesomeIcon icon={faCalendarDays} className="mr-1 h-3 w-3 text-primary" aria-hidden="true" />
                      {selectedBk.startDate || "TBD"} → {selectedBk.endDate || "TBD"} ({selectedBk.nights ?? 4}N/{selectedBk.days ?? 5}D)
                    </span>
                    <span>
                      <FontAwesomeIcon icon={faUsers} className="mr-1 h-3 w-3 text-primary" aria-hidden="true" />
                      {selectedBk.pax?.adults ?? 2} Adults
                      {(selectedBk.pax?.children ?? 0) > 0 ? `, ${selectedBk.pax.children} Children` : ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Customer Info */}
              <div className="rounded-2xl border border-[#eceef4] bg-[#f8f9fc] p-4 text-xs">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-muted">Customer Information</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Full Name</p>
                    <p className="mt-0.5 text-sm font-bold text-navy">{selectedBk.customerName || "Guest"}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Email</p>
                    <a href={`mailto:${selectedBk.customerEmail || ""}`} className="mt-0.5 block truncate font-medium text-blue-600 hover:underline">
                      {selectedBk.customerEmail || "No email"}
                    </a>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Phone</p>
                    {selectedBk.customerPhone ? (
                      <a href={`tel:${selectedBk.customerPhone}`} className="mt-0.5 block font-medium text-primary hover:underline">
                        {selectedBk.customerPhone}
                      </a>
                    ) : (
                      <span className="mt-0.5 block text-muted">No phone provided</span>
                    )}
                  </div>
                </div>

                {/* Quick Contact Actions: Call | Email | WhatsApp Client */}
                <div className="mt-3.5 flex flex-wrap gap-2 border-t border-[#e6e9f2] pt-3">
                  {selectedBk.customerPhone && (
                    <a
                      href={`tel:${String(selectedBk.customerPhone).replace(/\s+/g, "")}`}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 text-[11px] font-bold text-navy hover:border-primary hover:text-primary"
                    >
                      <FontAwesomeIcon icon={faPhone} className="h-3 w-3" aria-hidden="true" />
                      Call
                    </a>
                  )}
                  {selectedBk.customerEmail && (
                    <a
                      href={`mailto:${selectedBk.customerEmail}?subject=${encodeURIComponent(
                        `Regarding your NIMO-Travels booking ${selectedBk.referenceCode || ""}`
                      )}`}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 text-[11px] font-bold text-navy hover:border-blue-400 hover:text-blue-700"
                    >
                      <FontAwesomeIcon icon={faEnvelope} className="h-3 w-3" aria-hidden="true" />
                      Email
                    </a>
                  )}
                  {(() => {
                    const waHref = buildWhatsAppUrl(
                      selectedBk.customerPhone,
                      formatClientWhatsAppMessage({
                        customerName: selectedBk.customerName,
                        kind: "booking",
                        referenceCode: selectedBk.referenceCode,
                        title: selectedBk.title,
                        status: selectedBk.status,
                      })
                    );
                    if (!waHref) return null;
                    return (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#16a34a] px-3.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#15803d]"
                      >
                        <FontAwesomeIcon icon={faWhatsapp} className="h-3.5 w-3.5" aria-hidden="true" />
                        WhatsApp Client
                      </a>
                    );
                  })()}
                </div>
              </div>

              {/* Financial Summary */}
              <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-peach/45 p-4 text-xs">
                <div>
                  <p className="text-[10px] font-semibold text-muted">Total</p>
                  <p className="text-sm font-extrabold text-navy">{formatPrice(Number(selectedBk.totalPriceBase) || 0, currency)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-muted">Collected</p>
                  <p className="text-sm font-extrabold text-green-700">{formatPrice(Number(selectedBk.paidAmountBase) || 0, currency)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-muted">Balance Due</p>
                  <p className="text-sm font-extrabold text-primary">
                    {formatPrice(Math.max(0, (Number(selectedBk.totalPriceBase) || 0) - (Number(selectedBk.paidAmountBase) || 0)), currency)}
                  </p>
                </div>
              </div>

              {/* Quick Sub-item Counts */}
              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                {[
                  { label: "Travellers", count: (selectedBk.travellers ?? []).length },
                  { label: "Flights", count: (selectedBk.flights ?? []).length },
                  { label: "Transfers", count: (selectedBk.transfers ?? []).length },
                  { label: "Visa Items", count: (selectedBk.visaItems ?? []).length },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-[#eceef4] p-2.5 text-center">
                    <p className="text-base font-extrabold text-navy">{stat.count}</p>
                    <p className="text-[10px] text-muted">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Travellers Preview */}
              {(selectedBk.travellers ?? []).length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-navy">Travellers</p>
                  {selectedBk.travellers.map((tr: any, i: number) => (
                    <div key={i} className="flex items-center justify-between rounded-xl border border-[#eceef4] px-3.5 py-2 text-xs">
                      <span className="font-semibold text-navy">{tr?.fullName ?? "Traveller"}</span>
                      <span className="text-muted">{tr?.passportNumber ? `Passport: ${tr.passportNumber}` : tr?.type ?? "adult"}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Fulfillment Quick-Editors (Flights, Transfers, Visa, Insurance) */}
              <BookingFulfillmentEditor
                booking={{
                  flights: Array.isArray(selectedBk.flights) ? selectedBk.flights : [],
                  transfers: Array.isArray(selectedBk.transfers) ? selectedBk.transfers : [],
                  visaItems: Array.isArray(selectedBk.visaItems) ? selectedBk.visaItems : [],
                  insuranceItems: Array.isArray(selectedBk.insuranceItems) ? selectedBk.insuranceItems : [],
                }}
                onChange={(patch) => setSelectedBk({ ...selectedBk, ...patch })}
              />

              {/* Communication Reply & Notes inside Booking Drawer */}
              <div className="space-y-2.5 border-t border-[#eceef4] pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Customer Messages &amp; Notes</p>
                <div className="max-h-36 space-y-2 overflow-y-auto rounded-xl bg-[#f8f9fc] p-3">
                  {(selectedBk.communication ?? []).length === 0 ? (
                    <p className="text-xs italic text-muted">No messages yet.</p>
                  ) : (
                    selectedBk.communication.map((m: any, i: number) => (
                      <div key={i} className="rounded-xl border border-[#eceef4] bg-white p-2.5 text-xs">
                        <div className="flex justify-between text-[10px] text-muted">
                          <strong className="text-navy">{m?.senderName ?? "Agent"} ({m?.senderRole})</strong>
                          <span>{m?.createdAt ?? ""}</span>
                        </div>
                        <p className="mt-1 text-gray-700">{m?.message ?? ""}</p>
                      </div>
                    ))
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendDrawerMessage("booking")}
                    placeholder="Reply to customer..."
                    className="flex-1 rounded-full border border-[#e3e6ee] px-3.5 py-2 text-xs outline-none focus:border-primary"
                  />
                  <button type="button" onClick={() => sendDrawerMessage("booking")} aria-label="Send reply" className="btn-primary px-4 py-2 text-xs">
                    <FontAwesomeIcon icon={faPaperPlane} className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add operational note..."
                    className="min-w-[160px] flex-1 rounded-full border border-[#e3e6ee] px-3.5 py-1.5 text-xs outline-none focus:border-primary"
                  />
                  <select value={noteVisibility} onChange={(e) => setNoteVisibility(e.target.value as "shared" | "internal")} className="rounded-full border border-[#e3e6ee] bg-white px-2.5 py-1 text-[11px] font-semibold">
                    <option value="shared">Shared</option>
                    <option value="internal">Internal</option>
                  </select>
                  <button type="button" onClick={() => sendDrawerNote("booking")} className="rounded-full bg-navy px-3 py-1.5 text-[11px] font-bold text-white">
                    + Note
                  </button>
                </div>
              </div>

              {/* Editable Operations Controls */}
              <div className="space-y-3 border-t border-[#eceef4] pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Update Status &amp; Payment</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-status" className="mb-1 block text-xs font-bold text-navy">Trip Status</label>
                    <select id="bk-status" value={selectedBk.status} onChange={(e) => setSelectedBk({ ...selectedBk, status: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2 text-sm">
                      <option value="upcoming">Upcoming</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="bk-pay-status" className="mb-1 block text-xs font-bold text-navy">Payment Status</label>
                    <select id="bk-pay-status" value={selectedBk.paymentStatus} onChange={(e) => setSelectedBk({ ...selectedBk, paymentStatus: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2 text-sm">
                      <option value="unpaid">Unpaid</option>
                      <option value="partial">Partial</option>
                      <option value="paid">Paid</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="bk-paid" className="mb-1 block text-xs font-bold text-navy">Amount Collected (INR)</label>
                    <input id="bk-paid" type="number" min={0} value={selectedBk.paidAmountBase ?? 0} onChange={(e) => setSelectedBk({ ...selectedBk, paidAmountBase: Number(e.target.value) || 0 })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor="bk-agent" className="mb-1 block text-xs font-bold text-navy">Assigned Agent</label>
                    <input id="bk-agent" value={selectedBk.assignedAgentName ?? ""} onChange={(e) => setSelectedBk({ ...selectedBk, assignedAgentName: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm" />
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 border-t bg-[#f8f9fc] p-5 sm:grid-cols-2">
              <button type="button" onClick={handleSaveBooking} className="btn-primary w-full text-xs">
                Save Booking Updates
              </button>
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() =>
                  runExport(
                    "single-bk-pdf",
                    () =>
                      exportDetailPdf({
                        docTitle: "Booking Summary & Operations Sheet",
                        referenceCode: selectedBk.referenceCode || "BK",
                        statusLabel: selectedBk.status,
                        fileName: `booking-${selectedBk.referenceCode || "detail"}`,
                        sections: [
                          {
                            heading: "Trip Details",
                            rows: [
                              ["Package", selectedBk.title || "—"],
                              ["Route", selectedBk.routeSummary || "—"],
                              ["Travel Dates", `${selectedBk.startDate || "TBD"} to ${selectedBk.endDate || "TBD"}`],
                              ["Duration", `${selectedBk.nights ?? 4}N / ${selectedBk.days ?? 5}D`],
                              ["Travellers (Pax)", `${selectedBk.pax?.adults ?? 2} Adults, ${selectedBk.pax?.children ?? 0} Children`],
                              ["Assigned Agent", selectedBk.assignedAgentName || "Unassigned"],
                            ],
                          },
                          {
                            heading: "Customer Information",
                            rows: [
                              ["Full Name", selectedBk.customerName || "Guest"],
                              ["Email", selectedBk.customerEmail || "—"],
                              ["Phone", selectedBk.customerPhone || "—"],
                            ],
                          },
                          {
                            heading: "Payment Summary",
                            rows: [
                              ["Payment Status", String(selectedBk.paymentStatus ?? "unpaid").toUpperCase()],
                              ["Total Price", formatMoneyForExport(Number(selectedBk.totalPriceBase) || 0, currency)],
                              ["Amount Collected", formatMoneyForExport(Number(selectedBk.paidAmountBase) || 0, currency)],
                              [
                                "Balance Due",
                                formatMoneyForExport(
                                  Math.max(0, (Number(selectedBk.totalPriceBase) || 0) - (Number(selectedBk.paidAmountBase) || 0)),
                                  currency
                                ),
                              ],
                            ],
                          },
                          ...(Array.isArray(selectedBk.travellers) && selectedBk.travellers.length > 0
                            ? [
                                {
                                  heading: "Travellers",
                                  rows: selectedBk.travellers.map((tr: any, i: number): [string, string] => [
                                    `Traveller ${i + 1}`,
                                    `${tr?.fullName || "Guest"} (${tr?.type || "adult"}) — Passport: ${tr?.passportNumber || "Pending"}`,
                                  ]),
                                },
                              ]
                            : []),
                        ],
                      }),
                    "Booking PDF"
                  )
                }
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
              >
                <FontAwesomeIcon icon={faFilePdf} className="h-3.5 w-3.5" aria-hidden="true" />
                {exporting === "single-bk-pdf" ? "Generating..." : "Download PDF"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Manual Walk-in / Phone Booking & Enquiry Modal */}
      {quickCreateKind && (
        <QuickCreateModal
          kind={quickCreateKind}
          defaultAgentName={user?.name || ""}
          onClose={() => setQuickCreateKind(null)}
          onCreated={() => loadAll(true)}
          showToast={showToast}
        />
      )}

      {/* Ctrl+K Global Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        navItems={navItems}
        packages={packages}
        bookings={bookings}
        enquiries={enquiries}
        destinations={destinations}
        blogs={blogs}
        users={users}
        onNavigate={(next) => setSection(next)}
        onEditPackage={(pkg) => openEditPackage(pkg)}
        onSelectBooking={(b) => setSelectedBk({ ...b })}
        onSelectEnquiry={(e) => setSelectedEnq({ ...e })}
      />

      {/* P0 Safety: Delete Confirmation Modal */}
      <CustomizeDashboardDrawer
        open={customizeOpen}
        layout={adminLayout}
        itemLabels={navItemLabels}
        saving={savingLayout}
        onChange={setAdminLayout}
        onSave={() => void handleSaveAdminLayout()}
        onReset={() => void handleResetAdminLayout()}
        onClose={() => setCustomizeOpen(false)}
      />

      {confirmDelete && (
        <ConfirmDeleteModal
          label={confirmDelete.label}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const fn = confirmDelete.onConfirm;
            setConfirmDelete(null);
            await fn();
          }}
        />
      )}

      {/* Logout Confirmation Modal */}
      {logoutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Logout"
          onClick={() => !loggingOut && setLogoutModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-3xl bg-white p-6 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <FontAwesomeIcon icon={faRightFromBracket} className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-navy">Sign out of Admin?</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              You are currently signed in as{" "}
              <strong className="text-navy">{user?.email || user?.name || "Admin"}</strong>. Make sure
              any unsaved changes are saved before logging out.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutModalOpen(false)}
                className="min-h-[42px] rounded-full border border-[#e3e6ee] bg-white px-4 text-xs font-bold text-navy transition hover:bg-[#f6f7fb] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleAdminLogout()}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-rose-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60"
              >
                <FontAwesomeIcon icon={faRightFromBracket} className="h-3 w-3" aria-hidden="true" />
                {loggingOut ? "Signing out..." : "Yes, Logout"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
