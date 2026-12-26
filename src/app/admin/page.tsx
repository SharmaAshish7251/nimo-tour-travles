"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
  faArrowRight,
  faCalendarDays,
  faFileExcel,
  faFilePdf,
} from "@fortawesome/free-solid-svg-icons";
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

type AdminSection =
  | "dashboard"
  | "enquiries"
  | "bookings"
  | "packages"
  | "destinations"
  | "cms"
  | "users"
  | "settings";

const ENQUIRY_STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  quoted: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-indigo-50 text-indigo-700 border-indigo-200",
  converted: "bg-green-50 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
};

const PAYMENT_STATUS_STYLE: Record<string, string> = {
  paid: "bg-green-50 text-green-700 border-green-200",
  partial: "bg-amber-50 text-amber-700 border-amber-200",
  unpaid: "bg-red-50 text-red-700 border-red-200",
  refunded: "bg-gray-100 text-gray-600 border-gray-200",
};

const BOOKING_STATUS_STYLE: Record<string, string> = {
  upcoming: "bg-blue-50 text-blue-700",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
};

export default function AdminPage() {
  const { showToast, currency } = useApp();
  const [section, setSection] = useState<AdminSection>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  const [stats, setStats] = useState<any>({});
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
  const [enqView, setEnqView] = useState<"table" | "kanban">("table");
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
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Create Package Form
  const [newPkgOpen, setNewPkgOpen] = useState(false);
  const [newPkg, setNewPkg] = useState({
    title: "",
    destinationName: "Dubai",
    nights: 4,
    basePricePerPerson: 55000,
    originalPricePerPerson: 65000,
    hotelStarCategory: 4,
    coverImage: "/images/figma/extra_6.jpeg",
    summary: "",
  });

  const loadAll = async () => {
    setLoading(true);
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
        });
      }
      if (res.ok) {
        const d = await res.json();
        setDbConnected(Boolean(d?.connected));
        setStats(d?.stats ?? {});
        setPipeline(d?.pipeline ?? {});
        setDestBreakdown(Array.isArray(d?.destinationBreakdown) ? d.destinationBreakdown : []);
        setPackages(Array.isArray(d?.packages) ? d.packages : []);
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
    loadAll();
  }, []);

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

  const filteredEnquiries = useMemo(
    () =>
      enquiries.filter((e) => {
        const statusOk = enqFilter === "all" || e?.status === enqFilter;
        const qOk =
          !q ||
          (e?.referenceCode ?? "").toLowerCase().includes(q) ||
          (e?.customerName ?? "").toLowerCase().includes(q) ||
          (e?.title ?? "").toLowerCase().includes(q);
        return statusOk && qOk;
      }),
    [enquiries, enqFilter, q]
  );

  const filteredBookings = useMemo(
    () =>
      bookings.filter((b) => {
        const statusOk = bkFilter === "all" || b?.status === bkFilter;
        const qOk =
          !q ||
          (b?.referenceCode ?? "").toLowerCase().includes(q) ||
          (b?.customerName ?? "").toLowerCase().includes(q) ||
          (b?.title ?? "").toLowerCase().includes(q);
        return statusOk && qOk;
      }),
    [bookings, bkFilter, q]
  );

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

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/packages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPkg),
    });
    if (res.ok) {
      showToast("Package created & cache refreshed!");
      setNewPkgOpen(false);
      setNewPkg({ ...newPkg, title: "", summary: "" });
      loadAll();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data?.error || "Sign in as Admin to create packages", "error");
    }
  };

  const handleDeletePackage = async (slug: string) => {
    const res = await fetch(`/api/packages/${slug}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Package deleted");
      loadAll();
    } else {
      showToast("Sign in as Admin to delete packages", "error");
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

  const navItems = useMemo<{ id: AdminSection; label: string; icon: any; badge?: number }[]>(
    () => [
      { id: "dashboard", label: "Command Center", icon: faGaugeHigh },
      { id: "enquiries", label: "Enquiries & CRM", icon: faCommentDots, badge: Number(stats?.pendingEnquiries) || 0 },
      { id: "bookings", label: "Bookings & Ops", icon: faBriefcase, badge: Number(stats?.unpaidBookings) || 0 },
      { id: "packages", label: "Packages", icon: faBox },
      { id: "destinations", label: "Destinations", icon: faGlobe },
      { id: "cms", label: "Blogs & FAQs", icon: faFileLines },
      { id: "users", label: "Users & Agents", icon: faUsers },
      { id: "settings", label: "Settings & Cache", icon: faGear },
    ],
    [stats?.pendingEnquiries, stats?.unpaidBookings]
  );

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
      <div className="flex items-center justify-between border-b border-navy-border px-5 py-5">
        <div className="flex items-center gap-2.5">
          <img src="/svg/figma/logo_mark.svg" alt="NIMO-Travels" className="h-7 w-auto" />
          <div>
            <p className="text-base font-extrabold leading-tight">
              NIMO-<span className="text-primary">Travels</span>
            </p>
            <p className="text-[10px] uppercase tracking-wider text-white/50">Operations Hub</p>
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

      <nav className="flex-1 space-y-1 overflow-y-auto p-3.5 text-sm font-medium">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setSection(item.id);
              setMobileNavOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition ${
              section === item.id
                ? "bg-primary text-white shadow-pill"
                : "text-white/70 hover:bg-white/5 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-3">
              <FontAwesomeIcon icon={item.icon} className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </span>
            {(item.badge ?? 0) > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  section === item.id ? "bg-white/25 text-white" : "bg-primary text-white"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div className="border-t border-navy-border p-3.5">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2.5 text-xs font-semibold text-white/85 transition hover:bg-white/10"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Storefront
        </Link>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-[#f3f5fa] text-navy">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-navy text-white lg:flex">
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
                className="w-64 rounded-full border border-[#e3e6ee] bg-[#f8f9fc] py-2 pl-9 pr-4 text-xs outline-none focus:border-primary focus:bg-white md:w-80"
              />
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
          </div>
        </header>

        {/* Body Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
          ) : (
            <>
              {/* ========== DASHBOARD / COMMAND CENTER ========== */}
              {section === "dashboard" && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-extrabold text-navy">Operations Command Center</h1>
                      <p className="text-xs text-muted">
                        Real-time travel revenue, enquiry pipeline &amp; fulfillment alerts
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {renderExportButtons(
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
                      <button
                        type="button"
                        onClick={() => {
                          setSection("packages");
                          setNewPkgOpen(true);
                        }}
                        className="btn-primary text-xs"
                      >
                        <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" />
                        New Package
                      </button>
                    </div>
                  </div>

                  {/* KPI Cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      {
                        label: "Total Revenue (TTV)",
                        value: formatPrice(Number(stats?.revenue) || 0, currency),
                        sub: `Collected: ${formatPrice(Number(stats?.collected) || 0, currency)}`,
                        icon: faIndianRupeeSign,
                        color: "bg-peach text-primary",
                      },
                      {
                        label: "Avg Booking Value",
                        value: formatPrice(Number(stats?.avgBookingValue) || 0, currency),
                        sub: `${Number(stats?.bookings) || 0} confirmed bookings`,
                        icon: faChartLine,
                        color: "bg-blue-50 text-blue-600",
                      },
                      {
                        label: "Conversion Rate",
                        value: `${Number(stats?.conversionRate) || 0}%`,
                        sub: `${pipeline.converted ?? 0} of ${Number(stats?.enquiries) || 0} enquiries`,
                        icon: faPercent,
                        color: "bg-green-50 text-green-600",
                      },
                      {
                        label: "Outstanding Balance",
                        value: formatPrice(Number(stats?.outstandingBalance) || 0, currency),
                        sub: `${Number(stats?.unpaidBookings) || 0} pending payment(s)`,
                        icon: faWallet,
                        color: "bg-red-50 text-red-600",
                      },
                    ].map((kpi) => (
                      <div key={kpi.label} className="card-vt p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-medium text-muted">{kpi.label}</p>
                            <p className="mt-1 text-2xl font-extrabold text-navy">{kpi.value}</p>
                            <p className="mt-1 text-[11px] text-gray-500">{kpi.sub}</p>
                          </div>
                          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${kpi.color}`}>
                            <FontAwesomeIcon icon={kpi.icon} className="h-4 w-4" aria-hidden="true" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Exceptions + Sales Pipeline + Destination Breakdown */}
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                    {/* Urgent Action Items */}
                    <div className="card-vt p-5 xl:col-span-4">
                      <h2 className="flex items-center gap-2 text-sm font-bold text-navy">
                        <FontAwesomeIcon icon={faTriangleExclamation} className="h-4 w-4 text-amber-500" aria-hidden="true" />
                        Urgent / Action Required
                      </h2>
                      <div className="mt-4 space-y-2.5 text-xs">
                        <button
                          type="button"
                          onClick={() => { setSection("enquiries"); setEnqFilter("pending"); }}
                          className="flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-left transition hover:bg-amber-50"
                        >
                          <span className="font-semibold text-amber-900">
                            {Number(stats?.pendingEnquiries) || 0} Enquiries awaiting quote
                          </span>
                          <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-amber-700" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSection("bookings")}
                          className="flex w-full items-center justify-between rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-3 text-left transition hover:bg-red-50"
                        >
                          <span className="font-semibold text-red-900">
                            {Number(stats?.unpaidBookings) || 0} Bookings with pending balance
                          </span>
                          <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-red-700" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSection("packages")}
                          className="flex w-full items-center justify-between rounded-xl border border-green-200 bg-green-50/70 px-3.5 py-3 text-left transition hover:bg-green-50"
                        >
                          <span className="font-semibold text-green-900">
                            {Number(stats?.packages) || 0} Active packages live
                          </span>
                          <FontAwesomeIcon icon={faCircleCheck} className="h-3.5 w-3.5 text-green-700" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Sales Pipeline Funnel */}
                    <div className="card-vt p-5 xl:col-span-4">
                      <h2 className="text-sm font-bold text-navy">Enquiry Sales Pipeline</h2>
                      <div className="mt-4 space-y-3">
                        {[
                          { key: "pending", label: "New / Pending", color: "bg-amber-500" },
                          { key: "quoted", label: "Proposal / Quoted", color: "bg-blue-500" },
                          { key: "approved", label: "Approved", color: "bg-indigo-500" },
                          { key: "converted", label: "Converted (Won)", color: "bg-green-600" },
                        ].map((stage) => {
                          const count = pipeline[stage.key] ?? 0;
                          const pct = Math.round((count / totalPipeline) * 100);
                          return (
                            <div key={stage.key}>
                              <div className="mb-1 flex justify-between text-xs font-semibold">
                                <span className="text-gray-700">{stage.label}</span>
                                <span className="text-navy">{count}</span>
                              </div>
                              <div className="h-2.5 overflow-hidden rounded-full bg-[#eef0f6]">
                                <div className={`h-full rounded-full ${stage.color}`} style={{ width: `${Math.max(4, pct)}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Destination Breakdown */}
                    <div className="card-vt p-5 xl:col-span-4">
                      <h2 className="text-sm font-bold text-navy">Packages by Destination</h2>
                      <div className="mt-4 space-y-3">
                        {destBreakdown.length === 0 ? (
                          <p className="text-xs text-muted">No destination data yet.</p>
                        ) : (
                          destBreakdown.map((d) => {
                            const pct = Math.round(((Number(d?.packages) || 0) / maxDestPkg) * 100);
                            return (
                              <div key={d.name}>
                                <div className="mb-1 flex justify-between text-xs font-semibold">
                                  <span className="text-gray-700">{d.name}</span>
                                  <span className="text-primary">{d.packages} pkg(s)</span>
                                </div>
                                <div className="h-2.5 overflow-hidden rounded-full bg-peach">
                                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(8, pct)}%` }} />
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Active Bookings Feed */}
                  <div className="card-vt overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[#f0f2f7] px-5 py-4">
                      <h2 className="text-sm font-bold text-navy">Active Bookings &amp; Operations Feed</h2>
                      <button
                        type="button"
                        onClick={() => setSection("bookings")}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        View All →
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#f8f9fc] text-[11px] uppercase text-muted">
                          <tr>
                            <th className="px-5 py-3">Ref</th>
                            <th className="px-5 py-3">Client</th>
                            <th className="px-5 py-3">Package</th>
                            <th className="px-5 py-3">Dates</th>
                            <th className="px-5 py-3">Payment</th>
                            <th className="px-5 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0f2f7]">
                          {bookings.slice(0, 5).map((b) => (
                            <tr
                              key={b._id || b.referenceCode}
                              onClick={() => setSelectedBk(b)}
                              className="cursor-pointer transition hover:bg-peach/25"
                            >
                              <td className="px-5 py-3.5 font-mono font-bold text-primary">{b.referenceCode}</td>
                              <td className="px-5 py-3.5 font-semibold text-navy">{b.customerName}</td>
                              <td className="px-5 py-3.5 text-gray-600">{b.title}</td>
                              <td className="px-5 py-3.5 text-gray-600">{b.startDate} → {b.endDate}</td>
                              <td className="px-5 py-3.5">
                                <span className={`rounded-full border px-2.5 py-0.5 font-bold capitalize ${PAYMENT_STATUS_STYLE[b.paymentStatus] || PAYMENT_STATUS_STYLE.unpaid}`}>
                                  {b.paymentStatus}
                                </span>
                              </td>
                              <td className="px-5 py-3.5">
                                <span className={`rounded-full px-2.5 py-0.5 font-bold capitalize ${BOOKING_STATUS_STYLE[b.status] || BOOKING_STATUS_STYLE.upcoming}`}>
                                  {b.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {bookings.length === 0 && (
                            <tr>
                              <td colSpan={6} className="px-5 py-8 text-center text-muted">
                                No bookings yet. Convert an enquiry or book from the storefront.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ========== ENQUIRIES & CRM (TABLE + KANBAN) ========== */}
              {section === "enquiries" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-extrabold text-navy">Enquiries &amp; Lead CRM</h1>
                      <p className="text-xs text-muted">Click any lead to update quote, assign agent, or convert to booking</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {renderExportButtons(
                        "enq-xlsx",
                        "enq-pdf",
                        () =>
                          exportToExcel({
                            fileName: "enquiries",
                            sheetName: "Enquiries",
                            columns: enquiryColumns,
                            rows: filteredEnquiries,
                          }),
                        () =>
                          exportToPdf({
                            title: "Enquiries & Lead CRM Report",
                            subtitle: `Filter: ${enqFilter.toUpperCase()}`,
                            fileName: "enquiries",
                            columns: enquiryColumns,
                            rows: filteredEnquiries,
                          })
                      )}
                      <button
                        type="button"
                        onClick={() => setEnqView("table")}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${enqView === "table" ? "bg-navy text-white" : "bg-white text-navy"}`}
                      >
                        <FontAwesomeIcon icon={faTableList} className="h-3 w-3" aria-hidden="true" /> Table
                      </button>
                      <button
                        type="button"
                        onClick={() => setEnqView("kanban")}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${enqView === "kanban" ? "bg-navy text-white" : "bg-white text-navy"}`}
                      >
                        <FontAwesomeIcon icon={faColumns} className="h-3 w-3" aria-hidden="true" /> Pipeline
                      </button>
                    </div>
                  </div>

                  {enqView === "table" ? (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {["all", "pending", "quoted", "approved", "converted", "closed"].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setEnqFilter(st)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize ${
                              enqFilter === st ? "bg-primary text-white" : "bg-white text-navy hover:bg-peach"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <div className="card-vt overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b bg-[#f8f9fc] text-[11px] uppercase text-muted">
                            <tr>
                              <th className="px-5 py-3">Ref</th>
                              <th className="px-5 py-3">Customer</th>
                              <th className="px-5 py-3">Trip / Enquiry</th>
                              <th className="px-5 py-3">Quote</th>
                              <th className="px-5 py-3">Agent</th>
                              <th className="px-5 py-3">Status</th>
                              <th className="px-5 py-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#f0f2f7]">
                            {filteredEnquiries.map((e) => (
                              <tr
                                key={e._id || e.referenceCode}
                                onClick={() => setSelectedEnq({ ...e })}
                                className="cursor-pointer transition hover:bg-peach/20"
                              >
                                <td className="px-5 py-3.5 font-mono font-bold text-primary underline decoration-primary/40 underline-offset-2">{e.referenceCode}</td>
                                <td className="px-5 py-3.5">
                                  <p className="font-bold text-navy">{e.customerName}</p>
                                  <p className="text-[11px] text-muted">{e.customerEmail}</p>
                                </td>
                                <td className="px-5 py-3.5 text-gray-700">{e.title}</td>
                                <td className="px-5 py-3.5 font-bold text-navy">{formatPrice(Number(e.quotedPriceBase) || 0, currency)}</td>
                                <td className="px-5 py-3.5 text-gray-600">{e.assignedAgentName || "Unassigned"}</td>
                                <td className="px-5 py-3.5">
                                  <span className={`rounded-full border px-2.5 py-0.5 font-bold capitalize ${ENQUIRY_STATUS_STYLE[e.status] || ENQUIRY_STATUS_STYLE.pending}`}>
                                    {e.status}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedEnq({ ...e })}
                                    className="rounded-full bg-navy px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-primary"
                                  >
                                    Manage
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {filteredEnquiries.length === 0 && (
                              <tr><td colSpan={7} className="px-5 py-10 text-center text-muted">No enquiries match this filter.</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    /* Kanban Pipeline View */
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                      {(["pending", "quoted", "approved", "converted"] as const).map((col) => {
                        const colItems = filteredEnquiries.filter((e) => e.status === col);
                        return (
                          <div key={col} className="rounded-2xl bg-[#eaedf5] p-3">
                            <div className="mb-3 flex items-center justify-between px-1">
                              <h3 className="text-xs font-extrabold uppercase tracking-wider text-navy">{col}</h3>
                              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-navy">
                                {colItems.length}
                              </span>
                            </div>
                            <div className="space-y-2.5">
                              {colItems.map((item) => (
                                <button
                                  key={item._id || item.referenceCode}
                                  type="button"
                                  onClick={() => setSelectedEnq({ ...item })}
                                  className="w-full rounded-xl bg-white p-3.5 text-left shadow-sm transition hover:ring-2 hover:ring-primary/40"
                                >
                                  <p className="font-mono text-[10px] font-bold text-primary">{item.referenceCode}</p>
                                  <p className="mt-1 text-xs font-bold text-navy">{item.title}</p>
                                  <p className="mt-0.5 text-[11px] text-muted">{item.customerName}</p>
                                  <div className="mt-2.5 flex items-center justify-between border-t pt-2 text-[11px]">
                                    <span className="font-bold text-navy">{formatPrice(Number(item.quotedPriceBase) || 0, currency)}</span>
                                    <span className="text-muted">{item.assignedAgentName || "Unassigned"}</span>
                                  </div>
                                </button>
                              ))}
                              {colItems.length === 0 && (
                                <p className="rounded-xl border border-dashed border-gray-300 py-6 text-center text-[11px] text-muted">
                                  No leads
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ========== BOOKINGS & OPERATIONS ========== */}
              {section === "bookings" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-extrabold text-navy">Bookings &amp; Operations</h1>
                      <p className="text-xs text-muted">Track departures, payments, balance due &amp; fulfillment status</p>
                    </div>
                    {renderExportButtons(
                      "bk-xlsx",
                      "bk-pdf",
                      () =>
                        exportToExcel({
                          fileName: "bookings",
                          sheetName: "Bookings",
                          columns: bookingColumns,
                          rows: filteredBookings,
                        }),
                      () =>
                        exportToPdf({
                          title: "Bookings & Operations Report",
                          subtitle: `Filter: ${bkFilter.toUpperCase()}`,
                          fileName: "bookings",
                          columns: bookingColumns,
                          rows: filteredBookings,
                        })
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {["all", "upcoming", "completed", "cancelled"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setBkFilter(st)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize ${
                          bkFilter === st ? "bg-primary text-white" : "bg-white text-navy hover:bg-peach"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="card-vt overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b bg-[#f8f9fc] text-[11px] uppercase text-muted">
                        <tr>
                          <th className="px-5 py-3">Ref</th>
                          <th className="px-5 py-3">Customer</th>
                          <th className="px-5 py-3">Package</th>
                          <th className="px-5 py-3">Total / Paid</th>
                          <th className="px-5 py-3">Payment</th>
                          <th className="px-5 py-3">Trip Status</th>
                          <th className="px-5 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f2f7]">
                        {filteredBookings.map((b) => {
                          const balance = Math.max(0, (Number(b.totalPriceBase) || 0) - (Number(b.paidAmountBase) || 0));
                          return (
                            <tr
                              key={b._id || b.referenceCode}
                              onClick={() => setSelectedBk({ ...b })}
                              className="cursor-pointer transition hover:bg-peach/20"
                            >
                              <td className="px-5 py-3.5 font-mono font-bold text-primary underline decoration-primary/40 underline-offset-2">{b.referenceCode}</td>
                              <td className="px-5 py-3.5">
                                <p className="font-bold text-navy">{b.customerName}</p>
                                <p className="text-[11px] text-muted">{b.customerEmail}</p>
                              </td>
                              <td className="px-5 py-3.5">
                                <p className="font-semibold text-navy">{b.title}</p>
                                <p className="text-[11px] text-muted">
                                  <FontAwesomeIcon icon={faCalendarDays} className="mr-1 h-3 w-3" aria-hidden="true" />
                                  {b.startDate} → {b.endDate}
                                </p>
                              </td>
                              <td className="px-5 py-3.5">
                                <p className="font-bold text-navy">{formatPrice(Number(b.totalPriceBase) || 0, currency)}</p>
                                {balance > 0 ? (
                                  <p className="text-[10px] font-semibold text-red-600">Due: {formatPrice(balance, currency)}</p>
                                ) : (
                                  <p className="text-[10px] font-semibold text-green-600">Settled</p>
                                )}
                              </td>
                              <td className="px-5 py-3.5">
                                <span className={`rounded-full border px-2.5 py-0.5 font-bold capitalize ${PAYMENT_STATUS_STYLE[b.paymentStatus] || PAYMENT_STATUS_STYLE.unpaid}`}>
                                  {b.paymentStatus}
                                </span>
                              </td>
                              <td className="px-5 py-3.5">
                                <span className={`rounded-full px-2.5 py-0.5 font-bold capitalize ${BOOKING_STATUS_STYLE[b.status] || BOOKING_STATUS_STYLE.upcoming}`}>
                                  {b.status}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={(ev) => { ev.stopPropagation(); setSelectedBk({ ...b }); }}
                                  className="rounded-full bg-navy px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-primary"
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredBookings.length === 0 && (
                          <tr><td colSpan={7} className="px-5 py-10 text-center text-muted">No bookings match this filter.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========== PACKAGES ========== */}
              {section === "packages" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-extrabold text-navy">Packages Catalog</h1>
                      <p className="text-xs text-muted">{filteredPackages.length} holiday packages in MongoDB Atlas</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {renderExportButtons(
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
                      <button type="button" onClick={() => setNewPkgOpen((s) => !s)} className="btn-primary text-xs">
                        <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" />
                        {newPkgOpen ? "Close Form" : "Add Package"}
                      </button>
                    </div>
                  </div>

                  {newPkgOpen && (
                    <form onSubmit={handleCreatePackage} className="card-vt grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
                      <h3 className="text-base font-bold text-navy md:col-span-2">Create New Holiday Package</h3>

                      <div>
                        <label htmlFor="pkg-title" className="mb-1 block text-xs font-bold text-navy">
                          Package Title <span className="text-primary">*</span>
                        </label>
                        <input id="pkg-title" required placeholder="e.g. Dubai Highlights & Desert Safari" value={newPkg.title} onChange={(e) => setNewPkg({ ...newPkg, title: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>

                      <div>
                        <label htmlFor="pkg-destination" className="mb-1 block text-xs font-bold text-navy">
                          Destination <span className="text-primary">*</span>
                        </label>
                        <input id="pkg-destination" required placeholder="e.g. Dubai" value={newPkg.destinationName} onChange={(e) => setNewPkg({ ...newPkg, destinationName: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>

                      <div>
                        <label htmlFor="pkg-nights" className="mb-1 block text-xs font-bold text-navy">
                          Duration (Nights) <span className="text-primary">*</span>
                        </label>
                        <input id="pkg-nights" type="number" min={1} required value={newPkg.nights} onChange={(e) => setNewPkg({ ...newPkg, nights: Math.max(1, Number(e.target.value) || 1) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>

                      <div>
                        <label htmlFor="pkg-price" className="mb-1 block text-xs font-bold text-navy">
                          Price per Person (INR) <span className="text-primary">*</span>
                        </label>
                        <input id="pkg-price" type="number" min={0} required value={newPkg.basePricePerPerson} onChange={(e) => setNewPkg({ ...newPkg, basePricePerPerson: Math.max(0, Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>

                      <div>
                        <label htmlFor="pkg-original-price" className="mb-1 block text-xs font-bold text-navy">Original Price (INR)</label>
                        <input id="pkg-original-price" type="number" min={0} value={newPkg.originalPricePerPerson} onChange={(e) => setNewPkg({ ...newPkg, originalPricePerPerson: Math.max(0, Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>

                      <div>
                        <label htmlFor="pkg-stars" className="mb-1 block text-xs font-bold text-navy">Hotel Star Category</label>
                        <select id="pkg-stars" value={newPkg.hotelStarCategory} onChange={(e) => setNewPkg({ ...newPkg, hotelStarCategory: Number(e.target.value) || 4 })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary">
                          <option value={3}>3 Star</option>
                          <option value={4}>4 Star</option>
                          <option value={5}>5 Star</option>
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label htmlFor="pkg-summary" className="mb-1 block text-xs font-bold text-navy">Summary</label>
                        <textarea id="pkg-summary" rows={3} placeholder="Brief overview of stays, transfers, and key highlights..." value={newPkg.summary} onChange={(e) => setNewPkg({ ...newPkg, summary: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>

                      <div className="flex flex-wrap gap-2 md:col-span-2">
                        <button type="submit" className="btn-primary text-xs">Save Package</button>
                        <button type="button" onClick={() => setNewPkgOpen(false)} className="btn-outline text-xs">Cancel</button>
                      </div>
                    </form>
                  )}

                  <div className="card-vt overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b bg-[#f8f9fc] text-[11px] uppercase text-muted">
                        <tr>
                          <th className="px-5 py-3">Package</th>
                          <th className="px-5 py-3">Destination</th>
                          <th className="px-5 py-3">Duration</th>
                          <th className="px-5 py-3">Rating</th>
                          <th className="px-5 py-3">Price</th>
                          <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f2f7]">
                        {filteredPackages.map((p) => (
                          <tr key={p.slug} className="hover:bg-peach/15">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <img src={p.coverImage || "/images/figma/raw_20.png"} alt={p.title} className="h-11 w-14 shrink-0 rounded-lg object-cover" />
                                <div className="min-w-0">
                                  <p className="truncate font-bold text-navy">{p.title}</p>
                                  <p className="text-[11px] capitalize text-muted">{p.packageType || "customizable"}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3 text-gray-700">{p.destinationName}</td>
                            <td className="px-5 py-3 text-gray-700">{p.nights}N/{p.days}D</td>
                            <td className="px-5 py-3">
                              <span className="inline-flex items-center gap-1 rounded bg-navy px-2 py-0.5 font-bold text-white">
                                <FontAwesomeIcon icon={faStar} className="h-2.5 w-2.5 text-[#f5b400]" aria-hidden="true" />
                                {p.ratingAvg ?? 4.5}
                              </span>
                            </td>
                            <td className="px-5 py-3 font-extrabold text-primary">{formatPrice(Number(p.basePricePerPerson) || 0, currency)}</td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              <Link href={`/packages/${p.slug}`} className="mr-3 inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline">
                                <FontAwesomeIcon icon={faEye} className="h-3 w-3" aria-hidden="true" /> View
                              </Link>
                              <button type="button" onClick={() => handleDeletePackage(p.slug)} aria-label={`Delete ${p.title}`} className="text-red-500 hover:text-red-700">
                                <FontAwesomeIcon icon={faTrash} className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========== DESTINATIONS ========== */}
              {section === "destinations" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-extrabold text-navy">Destinations ({destinations.length})</h1>
                    {renderExportButtons(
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
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {destinations.map((d) => (
                      <div key={d.slug} className="card-vt overflow-hidden">
                        <img src={d.thumbnail || d.heroImage || "/images/figma/raw_20.png"} alt={d.name} className="h-36 w-full object-cover" />
                        <div className="p-4">
                          <p className="font-bold text-navy">{d.name}</p>
                          <p className="text-xs capitalize text-muted">{d.country} • {d.region}</p>
                          <p className="mt-2 text-xs font-semibold text-primary">{d.tourCount ?? 0}+ Tours</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ========== CMS (BLOGS & FAQS) ========== */}
              {section === "cms" && (
                <div className="space-y-6">
                  <h1 className="text-2xl font-extrabold text-navy">CMS — Travelogs &amp; FAQs</h1>
                  <div className="card-vt overflow-hidden">
                    <div className="border-b px-5 py-3.5 text-sm font-bold text-navy">Published Travelogs ({blogs.length})</div>
                    <div className="divide-y divide-[#f0f2f7]">
                      {blogs.map((b) => (
                        <div key={b.slug} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <img src={b.coverImage || "/images/figma/raw_11.png"} alt={b.title} className="h-12 w-16 rounded-lg object-cover" />
                            <div>
                              <p className="text-sm font-bold text-navy">{b.title}</p>
                              <p className="text-[11px] text-muted">{b.category} • {b.publishedAt} • By {b.authorName}</p>
                            </div>
                          </div>
                          <Link href={`/blogs/${b.slug}`} className="text-xs font-bold text-primary hover:underline">View →</Link>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="card-vt p-5">
                    <h2 className="text-sm font-bold text-navy">Active FAQs ({faqs.length})</h2>
                    <div className="mt-3 space-y-2.5 text-xs">
                      {faqs.map((f, i) => (
                        <div key={i} className="rounded-xl bg-[#f8f9fc] p-3.5">
                          <p className="font-bold text-navy">{f.question}</p>
                          <p className="mt-1 text-gray-600">{f.answer}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ========== USERS & AGENTS ========== */}
              {section === "users" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-extrabold text-navy">Users &amp; Travel Agents ({users.length})</h1>
                    {renderExportButtons(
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
                  </div>
                  <div className="card-vt overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b bg-[#f8f9fc] text-[11px] uppercase text-muted">
                        <tr>
                          <th className="px-5 py-3">Name</th>
                          <th className="px-5 py-3">Email</th>
                          <th className="px-5 py-3">Phone</th>
                          <th className="px-5 py-3">Role</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f2f7]">
                        {users.map((u) => (
                          <tr key={u._id || u.email}>
                            <td className="px-5 py-3.5 font-bold text-navy">{u.name}</td>
                            <td className="px-5 py-3.5 text-gray-600">{u.email}</td>
                            <td className="px-5 py-3.5 text-gray-600">{u.phone || "—"}</td>
                            <td className="px-5 py-3.5">
                              <span className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${u.role === "admin" ? "bg-navy text-white" : u.role === "agent" ? "bg-peach text-primary" : "bg-gray-100 text-gray-700"}`}>
                                {u.role}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========== SETTINGS, DYNAMIC PRICING & CACHE ========== */}
              {section === "settings" && (
                <form onSubmit={handleSaveSettings} className="max-w-5xl space-y-6">
                  <div>
                    <h1 className="text-2xl font-extrabold text-navy">Platform Settings &amp; Dynamic Pricing</h1>
                    <p className="text-xs text-muted">Changes save straight to MongoDB Atlas and update Trip Planner estimates live.</p>
                  </div>

                  {/* Brand Settings */}
                  <div className="card-vt space-y-4 p-6">
                    <h2 className="text-base font-bold text-navy">Brand &amp; Contact</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="set-brand" className="mb-1 block text-xs font-bold text-navy">Brand Name</label>
                        <input id="set-brand" value={brandSettings.brandName} onChange={(e) => setBrandSettings({ ...brandSettings, brandName: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label htmlFor="set-currency" className="mb-1 block text-xs font-bold text-navy">Base Currency</label>
                        <select id="set-currency" value={brandSettings.baseCurrency} onChange={(e) => setBrandSettings({ ...brandSettings, baseCurrency: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary">
                          <option value="INR">INR (₹)</option>
                          <option value="USD">USD ($)</option>
                          <option value="AED">AED</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="set-email" className="mb-1 block text-xs font-bold text-navy">Support Email</label>
                        <input id="set-email" value={brandSettings.contactEmail} onChange={(e) => setBrandSettings({ ...brandSettings, contactEmail: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label htmlFor="set-phone" className="mb-1 block text-xs font-bold text-navy">Support Phone</label>
                        <input id="set-phone" value={brandSettings.contactPhone} onChange={(e) => setBrandSettings({ ...brandSettings, contactPhone: e.target.value })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Trip Planner Pricing Rules & Simulator */}
                  <PricingEnginePanel
                    pricingConfig={pricingConfig}
                    setPricingConfig={setPricingConfig}
                    currency={currency}
                    saving={savingSettings}
                    onSave={() => {
                      const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
                      handleSaveSettings(fakeEvent);
                    }}
                  />

                  {/* Base Markups & Weighted Pax Multipliers */}
                  <div className="card-vt space-y-5 p-6">
                    <div>
                      <h2 className="text-base font-bold text-navy">Base Markups, Tax &amp; Pax Weights</h2>
                      <p className="text-xs text-muted">
                        Applied before conditional rules and guardrails.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <label htmlFor="pr-base" className="mb-1 block text-xs font-bold text-navy">Default Base / Day (INR)</label>
                        <input id="pr-base" type="number" min={0} value={pricingConfig.defaultBasePerNight} onChange={(e) => setPricingConfig({ ...pricingConfig, defaultBasePerNight: Math.max(0, Number(e.target.value) || 0) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
                        <p className="mt-0.5 text-[10px] text-muted">0 = show ₹0 until items are added</p>
                      </div>
                      <div>
                        <label htmlFor="pr-tax" className="mb-1 block text-xs font-bold text-navy">Tax / GST (%)</label>
                        <input id="pr-tax" type="number" min={0} max={50} step={1} value={Math.round(pricingConfig.taxPercent)} onChange={(e) => setPricingConfig({ ...pricingConfig, taxPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label htmlFor="pr-hotel-m" className="mb-1 block text-xs font-bold text-navy">Hotel Markup (%)</label>
                        <input id="pr-hotel-m" type="number" min={0} max={100} step={1} value={Math.round(pricingConfig.hotelMarkupPercent)} onChange={(e) => setPricingConfig({ ...pricingConfig, hotelMarkupPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label htmlFor="pr-act-m" className="mb-1 block text-xs font-bold text-navy">Activity Markup (%)</label>
                        <input id="pr-act-m" type="number" min={0} max={100} step={1} value={Math.round(pricingConfig.activityMarkupPercent)} onChange={(e) => setPricingConfig({ ...pricingConfig, activityMarkupPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
                      </div>
                      <div>
                        <label htmlFor="pr-tr-m" className="mb-1 block text-xs font-bold text-navy">Transfer Markup (%)</label>
                        <input id="pr-tr-m" type="number" min={0} max={100} step={1} value={Math.round(pricingConfig.transferMarkupPercent)} onChange={(e) => setPricingConfig({ ...pricingConfig, transferMarkupPercent: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary" />
                      </div>
                    </div>

                    <div className="border-t border-[#f0f2f7] pt-4">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">Activity Pax Price Share (Whole Numbers: 100% = Full Price)</p>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <div>
                          <label htmlFor="pr-adult" className="mb-1 block text-xs font-bold text-navy">Adult (%)</label>
                          <input id="pr-adult" type="number" min={0} max={500} step={1} value={Math.round((pricingConfig.adultMultiplier ?? 1) * 100)} onChange={(e) => setPricingConfig({ ...pricingConfig, adultMultiplier: Math.max(0, Math.round(Number(e.target.value) || 0)) / 100 })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-sm outline-none focus:border-primary" />
                        </div>
                        <div>
                          <label htmlFor="pr-child" className="mb-1 block text-xs font-bold text-navy">Child (%)</label>
                          <input id="pr-child" type="number" min={0} max={500} step={1} value={Math.round((pricingConfig.childMultiplier ?? 0.5) * 100)} onChange={(e) => setPricingConfig({ ...pricingConfig, childMultiplier: Math.max(0, Math.round(Number(e.target.value) || 0)) / 100 })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-sm outline-none focus:border-primary" />
                        </div>
                        <div>
                          <label htmlFor="pr-senior" className="mb-1 block text-xs font-bold text-navy">Senior (%)</label>
                          <input id="pr-senior" type="number" min={0} max={500} step={1} value={Math.round((pricingConfig.seniorMultiplier ?? 0.85) * 100)} onChange={(e) => setPricingConfig({ ...pricingConfig, seniorMultiplier: Math.max(0, Math.round(Number(e.target.value) || 0)) / 100 })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-sm outline-none focus:border-primary" />
                        </div>
                        <div>
                          <label htmlFor="pr-infant" className="mb-1 block text-xs font-bold text-navy">Infant (%)</label>
                          <input id="pr-infant" type="number" min={0} max={500} step={1} value={Math.round((pricingConfig.infantMultiplier ?? 0) * 100)} onChange={(e) => setPricingConfig({ ...pricingConfig, infantMultiplier: Math.max(0, Math.round(Number(e.target.value) || 0)) / 100 })} className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 text-sm outline-none focus:border-primary" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button type="submit" disabled={savingSettings} className="btn-primary text-xs">
                      {savingSettings ? "Saving..." : "Save Settings & Pricing Rules"}
                    </button>
                    <button type="button" onClick={handleRefreshCache} className="btn-outline text-xs">
                      <FontAwesomeIcon icon={faRotate} className="h-3.5 w-3.5" aria-hidden="true" />
                      Purge ISR &amp; Tag Cache
                    </button>
                  </div>
                </form>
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

              {/* Communication Preview */}
              {(selectedEnq.communication ?? []).length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-navy">Recent Communication</p>
                  {selectedEnq.communication.slice(-3).map((m: any, i: number) => (
                    <div key={i} className="rounded-xl border border-[#eceef4] bg-[#fafbfe] p-3 text-xs">
                      <div className="flex justify-between text-[10px] text-muted">
                        <strong className="text-navy">{m?.senderName ?? "Agent"}</strong>
                        <span>{m?.createdAt ?? ""}</span>
                      </div>
                      <p className="mt-1 text-gray-700">{m?.message ?? ""}</p>
                    </div>
                  ))}
                </div>
              )}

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
    </div>
  );
}
