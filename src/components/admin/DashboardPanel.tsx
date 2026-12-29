"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faIndianRupeeSign,
  faChartLine,
  faPercent,
  faWallet,
  faTriangleExclamation,
  faArrowRight,
  faCircleCheck,
  faClock,
  faPlaneDeparture,
  faPlug,
  faRotate,
  faInbox,
  faSuitcaseRolling,
  faEnvelope,
  faSliders,
} from "@fortawesome/free-solid-svg-icons";
import { formatPrice, type CurrencyCode } from "@/lib/utils";
import {
  getDefaultAdminLayout,
  type AdminLayoutConfig,
  type DashboardWidgetId,
  type InsightCardId,
  type KpiCardId,
} from "@/lib/adminLayoutDefaults";
import { RevenueTrendChart } from "./RevenueTrendChart";
import {
  BOOKING_STATUS_STYLE,
  ENQUIRY_STATUS_STYLE,
  PAYMENT_STATUS_STYLE,
  type AdminSection,
} from "./adminTypes";

export interface IntegrationStatus {
  mongodb?: boolean;
  instagram?: boolean;
  instagramAppConfigured?: boolean;
  email?: boolean;
  emailProvider?: "smtp" | "resend" | "none";
  jwt?: boolean;
  ai?: boolean;
  aiModel?: string;
}

export interface DashboardNavigateOptions {
  enqStatus?: string;
  bkStatus?: string;
  settingsTab?: "brand" | "pricing" | "integrations" | "system";
  searchQuery?: string;
}

interface Props {
  stats: any;
  integrations?: IntegrationStatus | null;
  pipeline: Record<string, number>;
  totalPipeline: number;
  destBreakdown: any[];
  maxDestPkg: number;
  bookings: any[];
  enquiries: any[];
  currency: CurrencyCode;
  exportControls: ReactNode;
  layoutConfig?: AdminLayoutConfig;
  onOpenCustomize?: () => void;
  onNavigate: (section: AdminSection, opts?: DashboardNavigateOptions) => void;
  onNewPackage: () => void;
  onSelectBooking: (booking: any) => void;
  onSelectEnquiry?: (enquiry: any) => void;
  onQuickCreate?: (kind: "booking" | "enquiry") => void;
  onRefresh?: () => Promise<void> | void;
}

type DateRangeKey = "all" | "30d" | "90d" | "ytd";
type FeedTabKey = "bookings" | "enquiries" | "alerts";

function isWithinRange(rawDate: unknown, range: DateRangeKey): boolean {
  if (range === "all") return true;
  if (!rawDate) return false;
  const ts = new Date(String(rawDate)).getTime();
  if (!Number.isFinite(ts)) return false;
  const now = new Date();
  if (range === "30d") return ts >= now.getTime() - 30 * 86400000;
  if (range === "90d") return ts >= now.getTime() - 90 * 86400000;
  if (range === "ytd") return ts >= new Date(now.getFullYear(), 0, 1).getTime();
  return true;
}

export function DashboardPanel({
  stats,
  integrations,
  pipeline,
  totalPipeline,
  destBreakdown,
  maxDestPkg,
  bookings,
  enquiries,
  currency,
  exportControls,
  layoutConfig,
  onOpenCustomize,
  onNavigate,
  onNewPackage,
  onSelectBooking,
  onSelectEnquiry,
  onQuickCreate,
  onRefresh,
}: Props) {
  const layout = layoutConfig ?? getDefaultAdminLayout();
  const [range, setRange] = useState<DateRangeKey>(layout.defaultDateRange);
  const [feedTab, setFeedTab] = useState<FeedTabKey>(layout.defaultFeedTab);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (layoutConfig?.defaultDateRange) setRange(layoutConfig.defaultDateRange);
  }, [layoutConfig?.defaultDateRange]);

  useEffect(() => {
    if (layoutConfig?.defaultFeedTab) setFeedTab(layoutConfig.defaultFeedTab);
  }, [layoutConfig?.defaultFeedTab]);

  const safeBookings = useMemo(() => (Array.isArray(bookings) ? bookings : []), [bookings]);
  const safeEnquiries = useMemo(() => (Array.isArray(enquiries) ? enquiries : []), [enquiries]);

  const filteredBookings = useMemo(
    () => safeBookings.filter((b) => isWithinRange(b?.createdAt || b?.startDate, range)),
    [safeBookings, range]
  );

  const filteredEnquiries = useMemo(
    () => safeEnquiries.filter((e) => isWithinRange(e?.createdAt || e?.startDate, range)),
    [safeEnquiries, range]
  );

  const activeMetrics = useMemo(() => {
    if (range === "all") {
      return {
        revenue: Number(stats?.revenue) || 0,
        collected: Number(stats?.collected) || 0,
        outstandingBalance: Number(stats?.outstandingBalance) || 0,
        avgBookingValue: Number(stats?.avgBookingValue) || 0,
        bookingsCount: Number(stats?.bookings) || 0,
        enquiriesCount: Number(stats?.enquiries) || 0,
        convertedCount: Number(pipeline?.converted) || 0,
        conversionRate: Number(stats?.conversionRate) || 0,
        unpaidBookings: Number(stats?.unpaidBookings) || 0,
        pendingEnquiries: Number(stats?.pendingEnquiries) || 0,
        stageCounts: {
          pending: Number(pipeline?.pending) || 0,
          quoted: Number(pipeline?.quoted) || 0,
          approved: Number(pipeline?.approved) || 0,
          converted: Number(pipeline?.converted) || 0,
        },
        pipelineTotal: Math.max(1, totalPipeline),
      };
    }

    const revenue = filteredBookings.reduce((s, b) => s + (Number(b?.totalPriceBase) || 0), 0);
    const collected = filteredBookings.reduce((s, b) => s + (Number(b?.paidAmountBase) || 0), 0);
    const unpaidBookings = filteredBookings.filter((b) => b?.paymentStatus !== "paid").length;
    const stageCounts = { pending: 0, quoted: 0, approved: 0, converted: 0 };
    for (const e of filteredEnquiries) {
      const st = String(e?.status ?? "");
      if (st in stageCounts) {
        stageCounts[st as keyof typeof stageCounts] += 1;
      }
    }
    const enquiriesCount = filteredEnquiries.length;
    const bookingsCount = filteredBookings.length;
    const conversionRate =
      enquiriesCount > 0 ? Math.round((stageCounts.converted / enquiriesCount) * 100) : 0;

    return {
      revenue,
      collected,
      outstandingBalance: Math.max(0, revenue - collected),
      avgBookingValue: bookingsCount > 0 ? Math.round(revenue / bookingsCount) : 0,
      bookingsCount,
      enquiriesCount,
      convertedCount: stageCounts.converted,
      conversionRate,
      unpaidBookings,
      pendingEnquiries: stageCounts.pending,
      stageCounts,
      pipelineTotal: Math.max(1, enquiriesCount),
    };
  }, [range, stats, pipeline, totalPipeline, filteredBookings, filteredEnquiries]);

  const { overdueEnquiries, urgentDepartures } = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const todayIso = new Date(now).toISOString().slice(0, 10);
    const in7Iso = new Date(now + 7 * dayMs).toISOString().slice(0, 10);

    const overdue = safeEnquiries.filter((e) => {
      if (e?.status !== "pending") return false;
      const t = e?.updatedAt || e?.createdAt;
      if (!t) return false;
      const ts = new Date(t).getTime();
      return Number.isFinite(ts) && now - ts > dayMs;
    });

    const departures = safeBookings.filter((b) => {
      if (b?.status !== "upcoming") return false;
      const start = String(b?.startDate ?? "").slice(0, 10);
      if (!start || start < todayIso || start > in7Iso) return false;
      const unpaid = b?.paymentStatus !== "paid";
      const missingFlights = !Array.isArray(b?.flights) || b.flights.length === 0;
      return unpaid || missingFlights;
    });

    return { overdueEnquiries: overdue, urgentDepartures: departures };
  }, [safeEnquiries, safeBookings]);

  const integrationItems = useMemo(() => {
    if (!integrations) return [];
    const emailLabel =
      integrations.emailProvider === "smtp"
        ? "Email (SMTP)"
        : integrations.emailProvider === "resend"
        ? "Email (Resend)"
        : "Email & SMTP";

    return [
      {
        key: "mongodb",
        label: "MongoDB Atlas",
        connected: Boolean(integrations.mongodb),
        hint: integrations.mongodb ? "Connected" : "Offline",
        target: "settings" as AdminSection,
        settingsTab: "system" as const,
      },
      {
        key: "instagram",
        label: "Instagram API",
        connected: Boolean(integrations.instagram),
        hint: integrations.instagram
          ? "Live Sync"
          : integrations.instagramAppConfigured
          ? "Ready — Click to Connect"
          : "Not Connected",
        target: "settings" as AdminSection,
        settingsTab: "integrations" as const,
      },
      {
        key: "email",
        label: emailLabel,
        connected: Boolean(integrations.email),
        hint: integrations.email ? "Connected" : "Not Connected",
        target: "settings" as AdminSection,
        settingsTab: "integrations" as const,
      },
      {
        key: "ai",
        label: "Gemini AI",
        connected: Boolean(integrations.ai),
        hint: integrations.ai ? integrations.aiModel || "Connected" : "DB Fallback Mode",
        target: "settings" as AdminSection,
        settingsTab: "integrations" as const,
      },
      {
        key: "jwt",
        label: "JWT Secret",
        connected: Boolean(integrations.jwt),
        hint: integrations.jwt ? "Configured" : "Dev Default",
        target: "settings" as AdminSection,
        settingsTab: "system" as const,
      },
    ];
  }, [integrations]);

  const disconnectedItems = integrationItems.filter((it) => !it.connected);
  const totalAlertsCount = overdueEnquiries.length + urgentDepartures.length;

  const handleRefresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  };

  const openAlertsFeed = () => {
    setFeedTab("alerts");
    document.getElementById("ops-live-feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const gapCls = layout.compactMode ? "space-y-4" : "space-y-6";
  const cardPadCls = layout.compactMode ? "p-4" : "p-5";

  const kpiDefinitions: Record<
    KpiCardId,
    { label: string; value: string; sub: string; icon: any; color: string; onClick: () => void }
  > = {
    revenue: {
      label: "Total Revenue (TTV)",
      value: formatPrice(activeMetrics.revenue, currency),
      sub: `Collected: ${formatPrice(activeMetrics.collected, currency)}`,
      icon: faIndianRupeeSign,
      color: "bg-peach text-primary",
      onClick: () => onNavigate("bookings", { bkStatus: "all" }),
    },
    avgBooking: {
      label: "Avg Booking Value",
      value: formatPrice(activeMetrics.avgBookingValue, currency),
      sub: `${activeMetrics.bookingsCount} confirmed booking(s)`,
      icon: faChartLine,
      color: "bg-blue-50 text-blue-600",
      onClick: () => onNavigate("bookings", { bkStatus: "all" }),
    },
    conversion: {
      label: "Conversion Rate",
      value: `${activeMetrics.conversionRate}%`,
      sub: `${activeMetrics.convertedCount} of ${activeMetrics.enquiriesCount} enquiries`,
      icon: faPercent,
      color: "bg-green-50 text-green-600",
      onClick: () => onNavigate("enquiries", { enqStatus: "converted" }),
    },
    outstanding: {
      label: "Outstanding Balance",
      value: formatPrice(activeMetrics.outstandingBalance, currency),
      sub: `${activeMetrics.unpaidBookings} pending payment(s)`,
      icon: faWallet,
      color: "bg-red-50 text-red-600",
      onClick: () => onNavigate("bookings", { bkStatus: "upcoming" }),
    },
  };

  const visibleKpis = layout.kpiOrder.filter((k) => k.enabled && kpiDefinitions[k.id]);
  const visibleInsights = layout.insightOrder.filter((i) => i.enabled);
  const insightSpanCls =
    visibleInsights.length === 1
      ? "xl:col-span-12"
      : visibleInsights.length === 2
      ? "xl:col-span-6"
      : "xl:col-span-4";

  const renderInsightCard = (id: InsightCardId) => {
    if (id === "alerts") {
      return (
        <div key="insight-alerts" className={`card-vt ${cardPadCls} ${insightSpanCls}`}>
          <h2 className="flex items-center gap-2 text-sm font-bold text-navy">
            <FontAwesomeIcon icon={faTriangleExclamation} className="h-4 w-4 text-amber-500" aria-hidden="true" />
            Urgent / Action Required
          </h2>
          <div className="mt-4 space-y-2.5 text-xs">
            <button
              type="button"
              onClick={() => onNavigate("enquiries", { enqStatus: "pending" })}
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-left transition hover:bg-amber-50"
            >
              <span className="font-semibold text-amber-900">
                {activeMetrics.pendingEnquiries} Enquiries awaiting quote
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-amber-700" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("bookings", { bkStatus: "upcoming" })}
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-3 text-left transition hover:bg-red-50"
            >
              <span className="font-semibold text-red-900">
                {activeMetrics.unpaidBookings} Bookings with pending balance
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-red-700" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={overdueEnquiries.length > 0 ? openAlertsFeed : () => onNavigate("enquiries", { enqStatus: "pending" })}
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-orange-200 bg-orange-50/70 px-3.5 py-3 text-left transition hover:bg-orange-50"
            >
              <span className="flex items-center gap-2 font-semibold text-orange-900">
                <FontAwesomeIcon icon={faClock} className="h-3.5 w-3.5 text-orange-600" aria-hidden="true" />
                {overdueEnquiries.length} Overdue enquiries (&gt;24h SLA)
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-orange-700" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={urgentDepartures.length > 0 ? openAlertsFeed : () => onNavigate("bookings", { bkStatus: "upcoming" })}
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-purple-200 bg-purple-50/70 px-3.5 py-3 text-left transition hover:bg-purple-50"
            >
              <span className="flex items-center gap-2 font-semibold text-purple-900">
                <FontAwesomeIcon icon={faPlaneDeparture} className="h-3.5 w-3.5 text-purple-600" aria-hidden="true" />
                {urgentDepartures.length} Departing in 7d needing action
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-purple-700" aria-hidden="true" />
            </button>
            {integrations && !integrations.email && (
              <button
                type="button"
                onClick={() => onNavigate("settings", { settingsTab: "integrations" })}
                className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-left transition hover:bg-amber-100/70"
              >
                <span className="flex items-center gap-2 font-semibold text-amber-900">
                  <FontAwesomeIcon icon={faEnvelope} className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  Email &amp; SMTP not connected
                </span>
                <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-amber-700" aria-hidden="true" />
              </button>
            )}
            {integrations && !integrations.instagram && (
              <button
                type="button"
                onClick={() => onNavigate("settings", { settingsTab: "integrations" })}
                className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-left transition hover:bg-amber-100/70"
              >
                <span className="flex items-center gap-2 font-semibold text-amber-900">
                  <FontAwesomeIcon icon={faPlug} className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  Instagram API not connected
                </span>
                <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-amber-700" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("packages")}
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-green-200 bg-green-50/70 px-3.5 py-3 text-left transition hover:bg-green-50"
            >
              <span className="font-semibold text-green-900">
                {Number(stats?.packages) || 0} Active packages live
              </span>
              <FontAwesomeIcon icon={faCircleCheck} className="h-3.5 w-3.5 text-green-700" aria-hidden="true" />
            </button>
          </div>
        </div>
      );
    }

    if (id === "pipeline") {
      return (
        <div key="insight-pipeline" className={`card-vt ${cardPadCls} ${insightSpanCls}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-navy">Enquiry Sales Pipeline</h2>
            <span className="text-[11px] text-muted">{activeMetrics.enquiriesCount} total</span>
          </div>
          <p className="mt-0.5 text-[11px] text-muted">Click any stage to filter enquiries</p>
          <div className="mt-4 space-y-2.5">
            {[
              { key: "pending", label: "New / Pending", color: "bg-amber-500" },
              { key: "quoted", label: "Proposal / Quoted", color: "bg-blue-500" },
              { key: "approved", label: "Approved", color: "bg-indigo-500" },
              { key: "converted", label: "Converted (Won)", color: "bg-green-600" },
            ].map((stage) => {
              const count = activeMetrics.stageCounts[stage.key as keyof typeof activeMetrics.stageCounts] ?? 0;
              const pct = Math.round((count / activeMetrics.pipelineTotal) * 100);
              return (
                <button
                  key={stage.key}
                  type="button"
                  onClick={() => onNavigate("enquiries", { enqStatus: stage.key })}
                  className="block w-full rounded-xl p-2 text-left transition hover:bg-[#f6f7fb]"
                >
                  <div className="mb-1 flex justify-between text-xs font-semibold">
                    <span className="text-gray-700">{stage.label}</span>
                    <span className="text-navy">
                      {count} <span className="font-normal text-muted">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#eef0f6]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${stage.color}`}
                      style={{ width: `${count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div key="insight-destinations" className={`card-vt ${cardPadCls} ${insightSpanCls}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-navy">Packages by Destination</h2>
          <button
            type="button"
            onClick={() => onNavigate("packages")}
            className="text-[11px] font-bold text-primary hover:underline"
          >
            All →
          </button>
        </div>
        <p className="mt-0.5 text-[11px] text-muted">Click a destination to filter packages</p>
        <div className="mt-4 space-y-2.5">
          {destBreakdown.length === 0 ? (
            <p className="text-xs text-muted">No destination data yet.</p>
          ) : (
            destBreakdown.map((d) => {
              const count = Number(d?.packages) || 0;
              const rev = Number(d?.revenue) || 0;
              const pct = Math.round((count / Math.max(1, maxDestPkg)) * 100);
              return (
                <button
                  key={d.name}
                  type="button"
                  onClick={() =>
                    onNavigate("packages", {
                      searchQuery: d.name === "Other" ? "" : String(d.name),
                    })
                  }
                  className="block w-full rounded-xl p-2 text-left transition hover:bg-peach/30"
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="truncate text-gray-700">{d.name}</span>
                    <span className="shrink-0 text-primary">
                      {count} pkg(s)
                      {rev > 0 && (
                        <span className="ml-1.5 font-normal text-muted">
                          · {formatPrice(rev, currency)}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-peach">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const renderWidget = (id: DashboardWidgetId) => {
    if (id === "integrations") {
      if (integrationItems.length === 0) return null;
      return (
        <div
          key="w-integrations"
          className={`card-vt ${layout.compactMode ? "p-3" : "p-4"} ${
            disconnectedItems.length > 0
              ? "border border-amber-300 bg-amber-50/75"
              : "border border-emerald-200 bg-emerald-50/50"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              className={`flex items-center gap-2 text-xs font-bold ${
                disconnectedItems.length > 0 ? "text-amber-900" : "text-emerald-900"
              }`}
            >
              <FontAwesomeIcon
                icon={disconnectedItems.length > 0 ? faPlug : faCircleCheck}
                className={`h-3.5 w-3.5 ${
                  disconnectedItems.length > 0 ? "text-amber-600" : "text-emerald-600"
                }`}
                aria-hidden="true"
              />
              {disconnectedItems.length > 0
                ? `${disconnectedItems.length} API ${
                    disconnectedItems.length === 1 ? "integration is" : "integrations are"
                  } not connected`
                : "All API integrations are connected"}
            </p>
            <div className="flex flex-wrap gap-2">
              {integrationItems.map((it) => (
                <button
                  key={it.key}
                  type="button"
                  onClick={() => onNavigate(it.target, { settingsTab: it.settingsTab })}
                  className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                    it.connected
                      ? "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                      : "border-amber-300 bg-white text-amber-800 shadow-sm hover:border-primary hover:text-primary"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      it.connected ? "bg-emerald-500" : "animate-pulse bg-amber-500"
                    }`}
                  />
                  {it.label}: {it.hint}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (id === "kpis") {
      if (visibleKpis.length === 0) return null;
      return (
        <div key="w-kpis" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Performance Snapshot
            </p>
            <div className="inline-flex rounded-full border border-[#e6e9f2] bg-white p-0.5 text-[11px] font-bold">
              {(
                [
                  { id: "all", label: "All Time" },
                  { id: "30d", label: "30 Days" },
                  { id: "90d", label: "90 Days" },
                  { id: "ytd", label: "This Year" },
                ] as { id: DateRangeKey; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`min-h-[30px] rounded-full px-3 transition ${
                    range === opt.id ? "bg-navy text-white shadow-sm" : "text-gray-600 hover:text-navy"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
              visibleKpis.length === 1
                ? "xl:grid-cols-1"
                : visibleKpis.length === 2
                ? "xl:grid-cols-2"
                : visibleKpis.length === 3
                ? "xl:grid-cols-3"
                : "xl:grid-cols-4"
            }`}
          >
            {visibleKpis.map(({ id: kId }) => {
              const kpi = kpiDefinitions[kId];
              return (
                <button
                  key={kId}
                  type="button"
                  onClick={kpi.onClick}
                  className={`card-vt group ${cardPadCls} text-left transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted">{kpi.label}</p>
                      <p className="mt-1 truncate text-2xl font-extrabold text-navy">{kpi.value}</p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-gray-500">
                        <span className="truncate">{kpi.sub}</span>
                        <FontAwesomeIcon
                          icon={faArrowRight}
                          className="h-2.5 w-2.5 shrink-0 text-primary opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </p>
                    </div>
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${kpi.color}`}>
                      <FontAwesomeIcon icon={kpi.icon} className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (id === "chart") {
      return (
        <RevenueTrendChart
          key="w-chart"
          bookings={range === "all" ? safeBookings : filteredBookings}
          enquiries={range === "all" ? safeEnquiries : filteredEnquiries}
          currency={currency}
        />
      );
    }

    if (id === "insights") {
      if (visibleInsights.length === 0) return null;
      return (
        <div key="w-insights" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {visibleInsights.map((ins) => renderInsightCard(ins.id))}
        </div>
      );
    }

    return (
      <div key="w-feed" id="ops-live-feed" className="card-vt overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0f2f7] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "bookings", label: `Active Bookings (${safeBookings.length})` },
                { id: "enquiries", label: `Recent Enquiries (${safeEnquiries.length})` },
                {
                  id: "alerts",
                  label: `Urgent Alerts (${totalAlertsCount})`,
                  warn: totalAlertsCount > 0,
                },
              ] as { id: FeedTabKey; label: string; warn?: boolean }[]
            ).map((t) => {
              const active = feedTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFeedTab(t.id)}
                  className={`min-h-[34px] rounded-full px-3.5 text-xs font-bold transition ${
                    active
                      ? t.warn
                        ? "bg-amber-600 text-white"
                        : "bg-navy text-white"
                      : t.warn
                      ? "bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "bg-[#f3f5fa] text-gray-700 hover:bg-peach hover:text-primary"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onNavigate(feedTab === "enquiries" ? "enquiries" : "bookings")}
            className="text-xs font-bold text-primary hover:underline"
          >
            View All →
          </button>
        </div>

        <div className="overflow-x-auto">
          {feedTab === "bookings" && (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8f9fc] text-[11px] uppercase text-muted">
                <tr>
                  <th className="px-5 py-3">Ref</th>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Package</th>
                  <th className="px-5 py-3">Dates</th>
                  <th className="px-5 py-3">Value</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f7]">
                {safeBookings.slice(0, 6).map((b) => (
                  <tr
                    key={b._id || b.referenceCode}
                    onClick={() => onSelectBooking(b)}
                    className="cursor-pointer transition hover:bg-peach/25"
                  >
                    <td className="px-5 py-3.5 font-mono font-bold text-primary">{b.referenceCode}</td>
                    <td className="px-5 py-3.5 font-semibold text-navy">{b.customerName}</td>
                    <td className="px-5 py-3.5 text-gray-600">{b.title}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-gray-600">
                      {b.startDate} → {b.endDate}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-bold text-navy">
                      {formatPrice(Number(b?.totalPriceBase) || 0, currency)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-bold capitalize ${
                          PAYMENT_STATUS_STYLE[b.paymentStatus] || PAYMENT_STATUS_STYLE.unpaid
                        }`}
                      >
                        {b.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold capitalize ${
                          BOOKING_STATUS_STYLE[b.status] || BOOKING_STATUS_STYLE.upcoming
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {safeBookings.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-muted">
                      No bookings yet. Convert an enquiry or create a walk-in booking.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {feedTab === "enquiries" && (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8f9fc] text-[11px] uppercase text-muted">
                <tr>
                  <th className="px-5 py-3">Ref</th>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Trip / Package</th>
                  <th className="px-5 py-3">Quoted</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f7]">
                {safeEnquiries.slice(0, 6).map((e) => (
                  <tr
                    key={e._id || e.referenceCode}
                    onClick={() =>
                      onSelectEnquiry ? onSelectEnquiry(e) : onNavigate("enquiries", { enqStatus: e?.status })
                    }
                    className="cursor-pointer transition hover:bg-peach/25"
                  >
                    <td className="px-5 py-3.5 font-mono font-bold text-primary">{e.referenceCode}</td>
                    <td className="px-5 py-3.5 font-semibold text-navy">{e.customerName}</td>
                    <td className="px-5 py-3.5 text-gray-600">{e.title}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-bold text-navy">
                      {formatPrice(Number(e?.quotedPriceBase) || 0, currency)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold capitalize ${
                          ENQUIRY_STATUS_STYLE[e.status] || ENQUIRY_STATUS_STYLE.pending
                        }`}
                      >
                        {e.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {safeEnquiries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-muted">
                      No enquiries yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {feedTab === "alerts" && (
            <div className="divide-y divide-[#f0f2f7]">
              {totalAlertsCount === 0 ? (
                <div className="flex items-center justify-center gap-2 px-5 py-10 text-xs font-semibold text-emerald-700">
                  <FontAwesomeIcon icon={faCircleCheck} className="h-4 w-4" aria-hidden="true" />
                  All clear — no overdue enquiries or urgent 7-day departures right now.
                </div>
              ) : (
                <>
                  {overdueEnquiries.map((e) => (
                    <div
                      key={`alert-enq-${e._id || e.referenceCode}`}
                      onClick={() =>
                        onSelectEnquiry ? onSelectEnquiry(e) : onNavigate("enquiries", { enqStatus: "pending" })
                      }
                      className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs transition hover:bg-orange-50/50"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-orange-800">
                          &gt;24h SLA
                        </span>
                        <span className="font-mono font-bold text-primary">{e.referenceCode}</span>
                        <span className="truncate font-semibold text-navy">{e.customerName}</span>
                        <span className="truncate text-muted">{e.title}</span>
                      </div>
                      <span className="font-bold text-orange-700">Send Quote →</span>
                    </div>
                  ))}
                  {urgentDepartures.map((b) => {
                    const unpaid = b?.paymentStatus !== "paid";
                    const missingFlights = !Array.isArray(b?.flights) || b.flights.length === 0;
                    return (
                      <div
                        key={`alert-bk-${b._id || b.referenceCode}`}
                        onClick={() => onSelectBooking(b)}
                        className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs transition hover:bg-purple-50/50"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-purple-800">
                            Departs {b.startDate}
                          </span>
                          <span className="font-mono font-bold text-primary">{b.referenceCode}</span>
                          <span className="truncate font-semibold text-navy">{b.customerName}</span>
                          <span className="text-muted">
                            {[unpaid ? "Payment due" : null, missingFlights ? "No flights added" : null]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </div>
                        <span className="font-bold text-purple-700">Open Booking →</span>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={gapCls}>
      {/* Header + Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Operations Command Center</h1>
          <p className="text-xs text-muted">
            Real-time travel revenue, enquiry pipeline &amp; fulfillment alerts
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenCustomize && (
            <button
              type="button"
              onClick={onOpenCustomize}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 text-xs font-bold text-navy transition hover:border-primary hover:bg-peach hover:text-primary"
            >
              <FontAwesomeIcon icon={faSliders} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Customize
            </button>
          )}
          {onRefresh && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 text-xs font-bold text-navy transition hover:bg-[#f8f9fc] disabled:opacity-60"
              aria-label="Refresh dashboard data"
            >
              <FontAwesomeIcon
                icon={faRotate}
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-primary" : ""}`}
                aria-hidden="true"
              />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          )}
          {onQuickCreate && (
            <>
              <button
                type="button"
                onClick={() => onQuickCreate("enquiry")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 text-xs font-bold text-navy transition hover:border-primary hover:text-primary"
              >
                <FontAwesomeIcon icon={faInbox} className="h-3.5 w-3.5" aria-hidden="true" />
                + Enquiry
              </button>
              <button
                type="button"
                onClick={() => onQuickCreate("booking")}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-3.5 text-xs font-bold text-navy transition hover:border-primary hover:text-primary"
              >
                <FontAwesomeIcon icon={faSuitcaseRolling} className="h-3.5 w-3.5" aria-hidden="true" />
                + Booking
              </button>
            </>
          )}
          {exportControls}
          <button
            type="button"
            onClick={onNewPackage}
            className="btn-primary min-h-[40px] text-xs"
          >
            <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" />
            New Package
          </button>
        </div>
      </div>

      {/* Render Dashboard Widgets in Admin's Saved Order */}
      {layout.dashboardWidgets
        .filter((w) => w.enabled)
        .map((w) => renderWidget(w.id))}

      {layout.dashboardWidgets.every((w) => !w.enabled) && (
        <div className="card-vt p-10 text-center text-xs text-muted">
          All dashboard widgets are hidden. Click{" "}
          <button
            type="button"
            onClick={onOpenCustomize}
            className="font-bold text-primary hover:underline"
          >
            Customize
          </button>{" "}
          to turn them back on.
        </div>
      )}
    </div>
  );
}
