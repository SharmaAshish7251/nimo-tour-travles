"use client";

import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChartColumn } from "@fortawesome/free-solid-svg-icons";
import { formatPrice, type CurrencyCode } from "@/lib/utils";

interface Props {
  bookings: any[];
  enquiries: any[];
  currency: CurrencyCode;
}

interface MonthBucket {
  key: string;
  label: string;
  revenue: number;
  bookings: number;
  enquiries: number;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getMonthKeyAndLabel(raw: any): { key: string; label: string } | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = d.getMonth();
  return {
    key: `${y}-${String(m + 1).padStart(2, "0")}`,
    label: `${MONTH_NAMES[m]} '${String(y).slice(-2)}`,
  };
}

export function RevenueTrendChart({ bookings, enquiries, currency }: Props) {
  const [metric, setMetric] = useState<"revenue" | "volume">("revenue");

  const buckets = useMemo<MonthBucket[]>(() => {
    const map = new Map<string, MonthBucket>();

    // Seed last 6 months ending at current month so chart always looks grounded
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const info = getMonthKeyAndLabel(d);
      if (info) {
        map.set(info.key, { key: info.key, label: info.label, revenue: 0, bookings: 0, enquiries: 0 });
      }
    }

    for (const b of Array.isArray(bookings) ? bookings : []) {
      const info = getMonthKeyAndLabel(b?.startDate || b?.createdAt);
      if (!info) continue;
      const cur = map.get(info.key) ?? { key: info.key, label: info.label, revenue: 0, bookings: 0, enquiries: 0 };
      cur.revenue += Number(b?.totalPriceBase) || 0;
      cur.bookings += 1;
      map.set(info.key, cur);
    }

    for (const e of Array.isArray(enquiries) ? enquiries : []) {
      const info = getMonthKeyAndLabel(e?.createdAt || e?.startDate);
      if (!info) continue;
      const cur = map.get(info.key) ?? { key: info.key, label: info.label, revenue: 0, bookings: 0, enquiries: 0 };
      cur.enquiries += 1;
      map.set(info.key, cur);
    }

    return Array.from(map.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-8);
  }, [bookings, enquiries]);

  const maxRevenue = useMemo(() => Math.max(1, ...buckets.map((b) => b.revenue)), [buckets]);
  const maxVolume = useMemo(
    () => Math.max(1, ...buckets.map((b) => Math.max(b.bookings, b.enquiries))),
    [buckets]
  );

  const totalRevShown = useMemo(() => buckets.reduce((s, b) => s + b.revenue, 0), [buckets]);
  const totalBkShown = useMemo(() => buckets.reduce((s, b) => s + b.bookings, 0), [buckets]);
  const totalEnqShown = useMemo(() => buckets.reduce((s, b) => s + b.enquiries, 0), [buckets]);

  return (
    <div className="card-vt p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-navy">
            <FontAwesomeIcon icon={faChartColumn} className="h-4 w-4 text-primary" aria-hidden="true" />
            Monthly Revenue &amp; Bookings Trend
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">
            {metric === "revenue"
              ? `Period Total: ${formatPrice(totalRevShown, currency)} across ${totalBkShown} booking(s)`
              : `${totalBkShown} booking(s) vs ${totalEnqShown} enquir${totalEnqShown === 1 ? "y" : "ies"}`}
          </p>
        </div>
        <div className="inline-flex rounded-full bg-[#f3f5fa] p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setMetric("revenue")}
            className={`min-h-[30px] rounded-full px-3.5 py-1 transition ${
              metric === "revenue" ? "bg-primary text-white shadow-sm" : "text-gray-600 hover:text-navy"
            }`}
          >
            Revenue
          </button>
          <button
            type="button"
            onClick={() => setMetric("volume")}
            className={`min-h-[30px] rounded-full px-3.5 py-1 transition ${
              metric === "volume" ? "bg-navy text-white shadow-sm" : "text-gray-600 hover:text-navy"
            }`}
          >
            Bookings vs Leads
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-4 text-[11px] font-semibold text-gray-600">
        {metric === "revenue" ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
            Booking Revenue ({currency})
          </span>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
              Confirmed Bookings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-navy" />
              Enquiries Received
            </span>
          </>
        )}
      </div>

      {/* Responsive Bar Chart */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="grid min-w-[420px] grid-flow-col items-end gap-3 border-b border-[#e8ebf2] px-1 pt-8">
          {buckets.map((b) => {
            const revPct = b.revenue > 0 ? Math.max(8, Math.round((b.revenue / maxRevenue) * 100)) : 2;
            const bkPct = b.bookings > 0 ? Math.max(10, Math.round((b.bookings / maxVolume) * 100)) : 2;
            const enqPct = b.enquiries > 0 ? Math.max(10, Math.round((b.enquiries / maxVolume) * 100)) : 2;

            return (
              <div key={b.key} className="group flex flex-col items-center gap-2">
                <div className="relative flex h-44 w-full items-end justify-center gap-1.5">
                  {metric === "revenue" ? (
                    <div
                      title={`${b.label}: ${formatPrice(b.revenue, currency)} (${b.bookings} bookings)`}
                      className={`w-full max-w-[42px] rounded-t-lg transition-all duration-300 ${
                        b.revenue > 0 ? "bg-gradient-to-t from-primary to-[#ff8f5c] group-hover:brightness-95" : "bg-[#eef0f6]"
                      }`}
                      style={{ height: `${revPct}%` }}
                    >
                      {b.revenue > 0 && (
                        <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-navy px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100">
                          {formatPrice(b.revenue, currency)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <>
                      <div
                        title={`${b.label}: ${b.bookings} bookings`}
                        className={`w-1/2 max-w-[20px] rounded-t-md transition-all duration-300 ${
                          b.bookings > 0 ? "bg-primary" : "bg-[#eef0f6]"
                        }`}
                        style={{ height: `${bkPct}%` }}
                      />
                      <div
                        title={`${b.label}: ${b.enquiries} enquiries`}
                        className={`w-1/2 max-w-[20px] rounded-t-md transition-all duration-300 ${
                          b.enquiries > 0 ? "bg-navy" : "bg-[#eef0f6]"
                        }`}
                        style={{ height: `${enqPct}%` }}
                      />
                      <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-navy px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100">
                        {b.bookings} bk / {b.enquiries} ld
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2 grid min-w-[420px] grid-flow-col gap-3 px-1 text-center">
          {buckets.map((b) => (
            <div key={`lbl-${b.key}`}>
              <p className="text-[11px] font-bold text-navy">{b.label}</p>
              <p className="text-[10px] text-muted">
                {metric === "revenue" ? `${b.bookings} bk` : `${b.bookings}/${b.enquiries}`}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
