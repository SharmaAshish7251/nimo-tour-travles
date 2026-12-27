"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClockRotateLeft, faRotate } from "@fortawesome/free-solid-svg-icons";
import { TravelLoader } from "@/components/TravelLoader";

export function AuditLogPanel() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/audit", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setLogs(Array.isArray(d?.logs) ? d.logs : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="card-vt p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-navy">
          <FontAwesomeIcon icon={faClockRotateLeft} className="h-4 w-4 text-primary" aria-hidden="true" />
          Recent Admin Activity Log
        </h2>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1 rounded-full border border-[#e3e6ee] px-3 py-1 text-[11px] font-bold text-navy hover:bg-[#f8f9fc]"
        >
          <FontAwesomeIcon icon={faRotate} className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </div>
      {loading ? (
        <TravelLoader compact label="Loading activity..." />
      ) : logs.length === 0 ? (
        <p className="py-4 text-xs text-muted">No admin actions recorded yet. Actions like page saves, role changes, and review moderation appear here automatically.</p>
      ) : (
        <div className="max-h-64 space-y-1.5 overflow-y-auto text-xs">
          {logs.map((l, i) => (
            <div key={l._id || i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f8f9fc] px-3 py-2">
              <p className="text-gray-700">
                <strong className="text-navy">{l.actorName}</strong>{" "}
                <span className="font-semibold text-primary">{l.action}</span>{" "}
                {l.entityType}
                {l.entityLabel ? `: "${l.entityLabel}"` : ""}
              </p>
              <span className="text-[10px] text-muted">
                {l.createdAt ? new Date(l.createdAt).toLocaleString("en-IN") : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
