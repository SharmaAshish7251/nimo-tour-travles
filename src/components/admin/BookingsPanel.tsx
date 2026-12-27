"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faChevronLeft,
  faChevronRight,
  faRotateLeft,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { formatPrice, type CurrencyCode } from "@/lib/utils";
import { BOOKING_STATUS_STYLE, PAYMENT_STATUS_STYLE, extractDateKey } from "./adminTypes";

interface Props {
  bookings: any[];
  globalSearch: string;
  currency: CurrencyCode;
  bkFilter: string;
  setBkFilter: (v: string) => void;
  exportControls: (rows: any[]) => ReactNode;
  onSelectBooking: (booking: any) => void;
  onCreateNew?: () => void;
  onBulkUpdate?: (ids: string[], patch: { status?: string; paymentStatus?: string }) => Promise<void>;
  onDelete?: (booking: any) => void;
}

const PAGE_SIZE = 10;

export function BookingsPanel({
  bookings,
  globalSearch,
  currency,
  bkFilter,
  setBkFilter,
  exportControls,
  onSelectBooking,
  onCreateNew,
  onBulkUpdate,
  onDelete,
}: Props) {
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkPayment, setBulkPayment] = useState("paid");
  const [bulkBusy, setBulkBusy] = useState(false);

  const agents = useMemo(() => {
    const set = new Set<string>();
    for (const b of bookings) {
      const a = String(b?.assignedAgentName ?? "").trim();
      if (a) set.add(a);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bkFilter !== "all" && b?.status !== bkFilter) return false;
      if (paymentFilter !== "all" && b?.paymentStatus !== paymentFilter) return false;
      if (agentFilter !== "all") {
        const a = String(b?.assignedAgentName ?? "").trim() || "Unassigned";
        if (a !== agentFilter) return false;
      }
      if (dateFrom || dateTo) {
        const key = extractDateKey(b);
        if (!key) return false;
        if (dateFrom && key < dateFrom) return false;
        if (dateTo && key > dateTo) return false;
      }
      if (!q) return true;
      return (
        String(b?.referenceCode ?? "").toLowerCase().includes(q) ||
        String(b?.customerName ?? "").toLowerCase().includes(q) ||
        String(b?.title ?? "").toLowerCase().includes(q) ||
        String(b?.customerEmail ?? "").toLowerCase().includes(q)
      );
    });
  }, [bookings, bkFilter, paymentFilter, agentFilter, dateFrom, dateTo, globalSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => {
    setPage(1);
  }, [bkFilter, paymentFilter, agentFilter, dateFrom, dateTo, globalSearch]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page]
  );

  const hasFilters =
    bkFilter !== "all" || paymentFilter !== "all" || agentFilter !== "all" || Boolean(dateFrom) || Boolean(dateTo);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Bookings &amp; Operations</h1>
          <p className="text-xs text-muted">Track departures, payments, balance due &amp; fulfillment status</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onCreateNew && (
            <button type="button" onClick={onCreateNew} className="btn-primary min-h-[38px] text-xs">
              <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
              New Booking
            </button>
          )}
          {exportControls(filtered)}
        </div>
      </div>

      {/* Filters */}
      <div className="card-vt flex flex-wrap items-center gap-2.5 p-3.5 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {["all", "upcoming", "completed", "cancelled"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setBkFilter(st)}
              className={`min-h-[32px] rounded-full px-3 py-1 font-bold capitalize transition ${
                bkFilter === st ? "bg-primary text-white" : "bg-[#f3f5fa] text-navy hover:bg-peach"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label="Filter by payment status"
            className="min-h-[34px] rounded-full border border-[#e3e6ee] bg-white px-3 font-semibold text-navy"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
            <option value="refunded">Refunded</option>
          </select>
          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            aria-label="Filter by assigned agent"
            className="min-h-[34px] rounded-full border border-[#e3e6ee] bg-white px-3 font-semibold text-navy"
          >
            <option value="all">All Agents</option>
            <option value="Unassigned">Unassigned</option>
            {agents.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Departure from"
            className="min-h-[34px] rounded-full border border-[#e3e6ee] bg-white px-3 text-[11px]"
          />
          <span className="text-muted">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Departure to"
            className="min-h-[34px] rounded-full border border-[#e3e6ee] bg-white px-3 text-[11px]"
          />
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setBkFilter("all");
                setPaymentFilter("all");
                setAgentFilter("all");
                setDateFrom("");
                setDateTo("");
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#e3e6ee] px-3 font-bold text-primary hover:bg-peach"
            >
              <FontAwesomeIcon icon={faRotateLeft} className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {selectedIds.length > 0 && onBulkUpdate && (
        <div className="card-vt flex flex-wrap items-center justify-between gap-2 border border-primary/30 bg-peach/60 px-4 py-2.5 text-xs">
          <p className="font-bold text-navy">{selectedIds.length} booking(s) selected</p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkPayment}
              onChange={(e) => setBulkPayment(e.target.value)}
              aria-label="Bulk payment status"
              className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs font-semibold text-navy"
            >
              <option value="unpaid">Payment: Unpaid</option>
              <option value="partial">Payment: Partial</option>
              <option value="paid">Payment: Paid</option>
              <option value="refunded">Payment: Refunded</option>
            </select>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={async () => {
                setBulkBusy(true);
                try {
                  await onBulkUpdate(selectedIds, { paymentStatus: bulkPayment });
                  setSelectedIds([]);
                } finally {
                  setBulkBusy(false);
                }
              }}
              className="btn-primary min-h-[32px] px-3 text-[11px] disabled:opacity-50"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-[11px] font-bold text-navy"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <div className="card-vt overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-[#f8f9fc] text-[11px] uppercase text-muted">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible bookings"
                    checked={paginated.length > 0 && paginated.every((b) => selectedIds.includes(String(b._id)))}
                    onChange={(ev) => {
                      const pageIds = paginated.map((b) => String(b._id)).filter(Boolean);
                      setSelectedIds((prev) =>
                        ev.target.checked
                          ? Array.from(new Set([...prev, ...pageIds]))
                          : prev.filter((id) => !pageIds.includes(id))
                      );
                    }}
                    className="accent-primary"
                  />
                </th>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Package</th>
                <th className="px-4 py-3">Total / Paid</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Trip Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f2f7]">
              {paginated.map((b) => {
                const id = String(b._id || "");
                const balance = Math.max(0, (Number(b.totalPriceBase) || 0) - (Number(b.paidAmountBase) || 0));
                return (
                  <tr
                    key={id || b.referenceCode}
                    onClick={() => onSelectBooking({ ...b })}
                    className="cursor-pointer transition hover:bg-peach/20"
                  >
                    <td className="px-4 py-3.5" onClick={(ev) => ev.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${b.referenceCode}`}
                        checked={selectedIds.includes(id)}
                        onChange={(ev) => {
                          setSelectedIds((prev) =>
                            ev.target.checked ? [...prev, id] : prev.filter((x) => x !== id)
                          );
                        }}
                        className="accent-primary"
                      />
                    </td>
                    <td className="px-4 py-3.5 font-mono font-bold text-primary underline decoration-primary/40 underline-offset-2">
                      {b.referenceCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-navy">{b.customerName}</p>
                      <p className="text-[11px] text-muted">{b.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-navy">{b.title}</p>
                      <p className="text-[11px] text-muted">
                        <FontAwesomeIcon icon={faCalendarDays} className="mr-1 h-3 w-3" aria-hidden="true" />
                        {b.startDate} → {b.endDate}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-navy">{formatPrice(Number(b.totalPriceBase) || 0, currency)}</p>
                      {balance > 0 ? (
                        <p className="text-[10px] font-semibold text-red-600">Due: {formatPrice(balance, currency)}</p>
                      ) : (
                        <p className="text-[10px] font-semibold text-green-600">Settled</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`rounded-full border px-2.5 py-0.5 font-bold capitalize ${PAYMENT_STATUS_STYLE[b.paymentStatus] || PAYMENT_STATUS_STYLE.unpaid}`}>
                        {b.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`rounded-full px-2.5 py-0.5 font-bold capitalize ${BOOKING_STATUS_STYLE[b.status] || BOOKING_STATUS_STYLE.upcoming}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onSelectBooking({ ...b });
                          }}
                          className="rounded-full bg-navy px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-primary"
                        >
                          Manage
                        </button>
                        {onDelete && (
                          <button
                            type="button"
                            aria-label={`Delete booking ${b.referenceCode}`}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onDelete(b);
                            }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-muted">
                    No bookings match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0f2f7] bg-[#fafbfe] px-5 py-3 text-xs">
            <p className="text-muted">
              Showing <strong>{(page - 1) * PAGE_SIZE + 1}</strong>–<strong>{Math.min(page * PAGE_SIZE, filtered.length)}</strong> of{" "}
              <strong>{filtered.length}</strong> bookings
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e3e6ee] bg-white text-navy disabled:opacity-40"
              >
                <FontAwesomeIcon icon={faChevronLeft} className="h-3 w-3" aria-hidden="true" />
              </button>
              <span className="px-2 font-bold text-navy">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e3e6ee] bg-white text-navy disabled:opacity-40"
              >
                <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
