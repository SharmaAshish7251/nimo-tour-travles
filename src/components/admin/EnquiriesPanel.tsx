"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTableList,
  faColumns,
  faArrowLeft,
  faArrowRight,
  faChevronLeft,
  faChevronRight,
  faRotateLeft,
  faPlus,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { formatPrice, type CurrencyCode } from "@/lib/utils";
import { ENQUIRY_STATUS_STYLE, KANBAN_STAGES, extractDateKey } from "./adminTypes";

interface Props {
  enquiries: any[];
  globalSearch: string;
  currency: CurrencyCode;
  enqFilter: string;
  setEnqFilter: (v: string) => void;
  exportControls: (rows: any[]) => ReactNode;
  onSelectEnquiry: (item: any) => void;
  onQuickMoveStage: (id: string, nextStatus: string) => Promise<void>;
  onCreateNew?: () => void;
  onBulkUpdate?: (ids: string[], patch: { status?: string; assignedAgentName?: string }) => Promise<void>;
  onDelete?: (item: any) => void;
}

const PAGE_SIZE = 10;

export function EnquiriesPanel({
  enquiries,
  globalSearch,
  currency,
  enqFilter,
  setEnqFilter,
  exportControls,
  onSelectEnquiry,
  onQuickMoveStage,
  onCreateNew,
  onBulkUpdate,
  onDelete,
}: Props) {
  const [enqView, setEnqViewState] = useState<"table" | "kanban">("table");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState("quoted");
  const [bulkBusy, setBulkBusy] = useState(false);

  const setEnqView = (next: "table" | "kanban") => {
    setEnqViewState(next);
    try {
      window.localStorage.setItem("nimo_enq_view", next);
      const url = new URL(window.location.href);
      url.searchParams.set("view", next);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("view");
      const saved = fromUrl || window.localStorage.getItem("nimo_enq_view");
      if (saved === "table" || saved === "kanban") setEnqViewState(saved);
    } catch {}
  }, []);
  const [agentFilter, setAgentFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [movingId, setMovingId] = useState<string | null>(null);

  const agents = useMemo(() => {
    const set = new Set<string>();
    for (const e of enquiries) {
      const a = String(e?.assignedAgentName ?? "").trim();
      if (a) set.add(a);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (enqFilter !== "all" && e?.status !== enqFilter) return false;
      if (agentFilter !== "all") {
        const a = String(e?.assignedAgentName ?? "").trim() || "Unassigned";
        if (a !== agentFilter) return false;
      }
      if (dateFrom || dateTo) {
        const key = extractDateKey(e);
        if (!key) return false;
        if (dateFrom && key < dateFrom) return false;
        if (dateTo && key > dateTo) return false;
      }
      if (!q) return true;
      return (
        String(e?.referenceCode ?? "").toLowerCase().includes(q) ||
        String(e?.customerName ?? "").toLowerCase().includes(q) ||
        String(e?.title ?? "").toLowerCase().includes(q) ||
        String(e?.customerEmail ?? "").toLowerCase().includes(q)
      );
    });
  }, [enquiries, enqFilter, agentFilter, dateFrom, dateTo, globalSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  useEffect(() => {
    setPage(1);
  }, [enqFilter, agentFilter, dateFrom, dateTo, globalSearch]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page]
  );

  const hasExtraFilters = agentFilter !== "all" || Boolean(dateFrom) || Boolean(dateTo) || enqFilter !== "all";

  const handleMove = async (id: string, targetStage: string) => {
    setMovingId(id);
    try {
      await onQuickMoveStage(id, targetStage);
    } finally {
      setMovingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Enquiries &amp; Lead CRM</h1>
          <p className="text-xs text-muted">
            Click any lead to update quote, assign agent, reply, or convert to booking
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onCreateNew && (
            <button type="button" onClick={onCreateNew} className="btn-primary min-h-[38px] text-xs">
              <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
              New Enquiry
            </button>
          )}
          {exportControls(filtered)}
          <button
            type="button"
            onClick={() => setEnqView("table")}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
              enqView === "table" ? "bg-navy text-white" : "bg-white text-navy"
            }`}
          >
            <FontAwesomeIcon icon={faTableList} className="h-3 w-3" aria-hidden="true" /> Table
          </button>
          <button
            type="button"
            onClick={() => setEnqView("kanban")}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold ${
              enqView === "kanban" ? "bg-navy text-white" : "bg-white text-navy"
            }`}
          >
            <FontAwesomeIcon icon={faColumns} className="h-3 w-3" aria-hidden="true" /> Pipeline
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card-vt flex flex-wrap items-center gap-2.5 p-3.5 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {["all", "pending", "quoted", "approved", "converted", "closed"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setEnqFilter(st)}
              className={`min-h-[32px] rounded-full px-3 py-1 font-bold capitalize transition ${
                enqFilter === st ? "bg-primary text-white" : "bg-[#f3f5fa] text-navy hover:bg-peach"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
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
            aria-label="From date"
            className="min-h-[34px] rounded-full border border-[#e3e6ee] bg-white px-3 text-[11px]"
          />
          <span className="text-muted">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            className="min-h-[34px] rounded-full border border-[#e3e6ee] bg-white px-3 text-[11px]"
          />
          {hasExtraFilters && (
            <button
              type="button"
              onClick={() => {
                setEnqFilter("all");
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
          <p className="font-bold text-navy">{selectedIds.length} enquiry(s) selected</p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              aria-label="Bulk enquiry status"
              className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs font-semibold text-navy"
            >
              <option value="pending">Set: Pending</option>
              <option value="quoted">Set: Quoted</option>
              <option value="approved">Set: Approved</option>
              <option value="closed">Set: Closed</option>
            </select>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={async () => {
                setBulkBusy(true);
                try {
                  await onBulkUpdate(selectedIds, { status: bulkStatus });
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

      {enqView === "table" ? (
        <div className="card-vt overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-[#f8f9fc] text-[11px] uppercase text-muted">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all visible enquiries"
                      checked={paginated.length > 0 && paginated.every((e) => selectedIds.includes(String(e._id)))}
                      onChange={(ev) => {
                        const pageIds = paginated.map((e) => String(e._id)).filter(Boolean);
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
                  <th className="px-4 py-3">Trip / Enquiry</th>
                  <th className="px-4 py-3">Quote</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f7]">
                {paginated.map((e) => {
                  const id = String(e._id || "");
                  return (
                  <tr
                    key={id || e.referenceCode}
                    onClick={() => onSelectEnquiry({ ...e })}
                    className="cursor-pointer transition hover:bg-peach/20"
                  >
                    <td className="px-4 py-3.5" onClick={(ev) => ev.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${e.referenceCode}`}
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
                      {e.referenceCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-navy">{e.customerName}</p>
                      <p className="text-[11px] text-muted">{e.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3.5 text-gray-700">{e.title}</td>
                    <td className="px-4 py-3.5 font-bold text-navy">
                      {formatPrice(Number(e.quotedPriceBase) || 0, currency)}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">{e.assignedAgentName || "Unassigned"}</td>
                    <td className="px-4 py-3.5">
                      <span className={`rounded-full border px-2.5 py-0.5 font-bold capitalize ${ENQUIRY_STATUS_STYLE[e.status] || ENQUIRY_STATUS_STYLE.pending}`}>
                        {e.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onSelectEnquiry({ ...e });
                          }}
                          className="rounded-full bg-navy px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-primary"
                        >
                          Manage
                        </button>
                        {onDelete && (
                          <button
                            type="button"
                            aria-label={`Delete enquiry ${e.referenceCode}`}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onDelete(e);
                            }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );})}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center text-muted">
                      No enquiries match these filters.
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
                <strong>{filtered.length}</strong> enquiries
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
      ) : (
        /* Kanban Pipeline View with quick-move ← / → controls */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {KANBAN_STAGES.map((col, colIdx) => {
            const colItems = filtered.filter((e) => e.status === col);
            const prevStage = colIdx > 0 ? KANBAN_STAGES[colIdx - 1] : null;
            const nextStage = colIdx < KANBAN_STAGES.length - 1 ? KANBAN_STAGES[colIdx + 1] : null;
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
                    <div
                      key={item._id || item.referenceCode}
                      className="rounded-xl bg-white p-3.5 shadow-sm transition hover:ring-2 hover:ring-primary/40"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectEnquiry({ ...item })}
                        className="w-full text-left"
                      >
                        <p className="font-mono text-[10px] font-bold text-primary">{item.referenceCode}</p>
                        <p className="mt-1 text-xs font-bold text-navy">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-muted">{item.customerName}</p>
                      </button>
                      <div className="mt-2.5 flex items-center justify-between border-t pt-2 text-[11px]">
                        <span className="font-bold text-navy">{formatPrice(Number(item.quotedPriceBase) || 0, currency)}</span>
                        <span className="text-muted">{item.assignedAgentName || "Unassigned"}</span>
                      </div>
                      {item._id && (
                        <div className="mt-2 flex items-center justify-between gap-1.5">
                          <button
                            type="button"
                            disabled={!prevStage || movingId === item._id}
                            onClick={() => prevStage && handleMove(item._id, prevStage)}
                            aria-label={`Move ${item.referenceCode} back to ${prevStage}`}
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#e3e6ee] px-2 py-1 text-[10px] font-bold capitalize text-navy transition hover:bg-[#f3f5fa] disabled:opacity-30"
                          >
                            <FontAwesomeIcon icon={faArrowLeft} className="h-2.5 w-2.5" aria-hidden="true" />
                            {prevStage || "Start"}
                          </button>
                          <button
                            type="button"
                            disabled={!nextStage || movingId === item._id}
                            onClick={() => nextStage && handleMove(item._id, nextStage)}
                            aria-label={`Move ${item.referenceCode} forward to ${nextStage}`}
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-peach px-2 py-1 text-[10px] font-bold capitalize text-primary transition hover:bg-primary hover:text-white disabled:opacity-30"
                          >
                            {nextStage || "Won"}
                            <FontAwesomeIcon icon={faArrowRight} className="h-2.5 w-2.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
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
  );
}
