"use client";

import { useMemo, type ReactNode } from "react";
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
} from "@fortawesome/free-solid-svg-icons";
import { formatPrice, type CurrencyCode } from "@/lib/utils";
import { RevenueTrendChart } from "./RevenueTrendChart";
import { BOOKING_STATUS_STYLE, PAYMENT_STATUS_STYLE, type AdminSection } from "./adminTypes";

interface Props {
  stats: any;
  pipeline: Record<string, number>;
  totalPipeline: number;
  destBreakdown: any[];
  maxDestPkg: number;
  bookings: any[];
  enquiries: any[];
  currency: CurrencyCode;
  exportControls: ReactNode;
  onNavigate: (section: AdminSection, opts?: { enqStatus?: string }) => void;
  onNewPackage: () => void;
  onSelectBooking: (booking: any) => void;
}

export function DashboardPanel({
  stats,
  pipeline,
  totalPipeline,
  destBreakdown,
  maxDestPkg,
  bookings,
  enquiries,
  currency,
  exportControls,
  onNavigate,
  onNewPackage,
  onSelectBooking,
}: Props) {
  const { overdueEnquiries, urgentDepartures } = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const todayIso = new Date(now).toISOString().slice(0, 10);
    const in7Iso = new Date(now + 7 * dayMs).toISOString().slice(0, 10);

    const overdue = (Array.isArray(enquiries) ? enquiries : []).filter((e) => {
      if (e?.status !== "pending") return false;
      const t = e?.updatedAt || e?.createdAt;
      if (!t) return false;
      const ts = new Date(t).getTime();
      return Number.isFinite(ts) && now - ts > dayMs;
    });

    const departures = (Array.isArray(bookings) ? bookings : []).filter((b) => {
      if (b?.status !== "upcoming") return false;
      const start = String(b?.startDate ?? "").slice(0, 10);
      if (!start || start < todayIso || start > in7Iso) return false;
      const unpaid = b?.paymentStatus !== "paid";
      const missingFlights = !Array.isArray(b?.flights) || b.flights.length === 0;
      return unpaid || missingFlights;
    });

    return { overdueEnquiries: overdue, urgentDepartures: departures };
  }, [enquiries, bookings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Operations Command Center</h1>
          <p className="text-xs text-muted">
            Real-time travel revenue, enquiry pipeline &amp; fulfillment alerts
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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

      {/* Monthly Revenue & Bookings Trend Chart */}
      <RevenueTrendChart bookings={bookings} enquiries={enquiries} currency={currency} />

      {/* Exceptions + Sales Pipeline + Destination Breakdown */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="card-vt p-5 xl:col-span-4">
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
                {Number(stats?.pendingEnquiries) || 0} Enquiries awaiting quote
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-amber-700" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("bookings")}
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-3 text-left transition hover:bg-red-50"
            >
              <span className="font-semibold text-red-900">
                {Number(stats?.unpaidBookings) || 0} Bookings with pending balance
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-red-700" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("enquiries", { enqStatus: "pending" })}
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
              onClick={() => onNavigate("bookings")}
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-purple-200 bg-purple-50/70 px-3.5 py-3 text-left transition hover:bg-purple-50"
            >
              <span className="flex items-center gap-2 font-semibold text-purple-900">
                <FontAwesomeIcon icon={faPlaneDeparture} className="h-3.5 w-3.5 text-purple-600" aria-hidden="true" />
                {urgentDepartures.length} Departing in 7d needing action
              </span>
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-purple-700" aria-hidden="true" />
            </button>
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
            onClick={() => onNavigate("bookings")}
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
                  onClick={() => onSelectBooking(b)}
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
  );
}
