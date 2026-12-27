"use client";

import { useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClockRotateLeft,
  faRotate,
  faMagnifyingGlass,
  faChevronLeft,
  faChevronRight,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { TravelLoader } from "@/components/TravelLoader";

const PAGE_SIZE = 10;

interface AuditLogEntry {
  _id?: string;
  actorName?: string;
  actorEmail?: string;
  actorRole?: string;
  action?: string;
  entityType?: string;
  entityLabel?: string;
  createdAt?: string;
}

export function AuditLogPanel() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [page, setPage] = useState(1);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/audit", { cache: "no-store" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d?.error || "Could not load audit logs.");
        return;
      }
      const d = await res.json();
      setLogs(Array.isArray(d?.logs) ? d.logs : []);
      setPage(1);
    } catch {
      setError("Network error loading audit logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const entityTypes = useMemo(() => {
    const set = new Set<string>();
    for (const l of logs) {
      const t = String(l?.entityType ?? "").trim();
      if (t) set.add(t);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (entityFilter !== "all" && String(l?.entityType ?? "") !== entityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(l?.actorName ?? "").toLowerCase().includes(q) ||
        String(l?.action ?? "").toLowerCase().includes(q) ||
        String(l?.entityType ?? "").toLowerCase().includes(q) ||
        String(l?.entityLabel ?? "").toLowerCase().includes(q)
      );
    });
  }, [logs, search, entityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  return (
    <div className="card-vt p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-navy">
            <FontAwesomeIcon icon={faClockRotateLeft} className="h-4 w-4 text-primary" aria-hidden="true" />
            Recent Admin Activity Log
          </h2>
          <p className="text-[11px] text-muted">
            Showing {filtered.length} of {logs.length} recorded actions
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#e3e6ee] px-3.5 py-1.5 text-[11px] font-bold text-navy hover:bg-[#f8f9fc]"
        >
          <FontAwesomeIcon icon={faRotate} className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1 min-w-0">
          <FontAwesomeIcon
            icon={faMagnifyingGlass}
            className="pointer-events-none absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by actor, action, or item..."
            aria-label="Filter audit logs"
            className="w-full rounded-xl border border-[#e3e6ee] bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-primary"
          />
        </div>
        <select
          value={entityFilter}
          onChange={(e) => {
            setEntityFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by entity type"
          className="rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 text-xs font-medium text-navy outline-none focus:border-primary sm:w-44"
        >
          <option value="all">All Entities</option>
          {entityTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TravelLoader compact label="Loading activity..." />
      ) : error ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 px-3.5 py-3 text-xs text-red-700">
          <span className="flex items-center gap-2">
            <FontAwesomeIcon icon={faTriangleExclamation} className="h-3.5 w-3.5" aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={load}
            className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      ) : visible.length === 0 ? (
        <p className="py-4 text-xs text-muted">
          {logs.length === 0
            ? "No admin actions recorded yet. Actions like page saves, package edits, role changes, and bookings appear here automatically."
            : "No activity matches the selected filters."}
        </p>
      ) : (
        <>
          <div className="space-y-1.5 text-xs">
            {visible.map((l, i) => (
              <div
                key={l._id || i}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8f9fc] px-3 py-2"
              >
                <p className="min-w-0 break-words text-gray-700">
                  <strong className="text-navy">{l.actorName || "Admin"}</strong>{" "}
                  <span className="rounded-full bg-peach px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                    {l.action || "action"}
                  </span>{" "}
                  <span className="font-semibold text-navy">{l.entityType || "item"}</span>
                  {l.entityLabel ? `: "${l.entityLabel}"` : ""}
                </p>
                <span className="shrink-0 text-[10px] text-muted">
                  {l.createdAt ? new Date(l.createdAt).toLocaleString("en-IN") : ""}
                </span>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#eef0f5] pt-3 text-[11px] text-muted">
              <span>
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous audit log page"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#e3e6ee] px-2.5 font-semibold text-navy hover:bg-[#f8f9fc] disabled:opacity-40"
                >
                  <FontAwesomeIcon icon={faChevronLeft} className="h-2.5 w-2.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next audit log page"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#e3e6ee] px-2.5 font-semibold text-navy hover:bg-[#f8f9fc] disabled:opacity-40"
                >
                  Next
                  <FontAwesomeIcon icon={faChevronRight} className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
