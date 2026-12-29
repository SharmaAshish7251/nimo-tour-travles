"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faWandMagicSparkles,
  faRotate,
  faMagnifyingGlass,
  faTrash,
  faComments,
  faBan,
  faLocationDot,
  faMessage,
  faClock,
} from "@fortawesome/free-solid-svg-icons";
import { TravelLoader } from "@/components/TravelLoader";

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
  onRequestDelete: (label: string, onConfirm: () => Promise<void>) => void;
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
  "in-scope": { label: "In-Scope", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  "not-found": { label: "Missing Dest.", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  denied: { label: "Denied", cls: "bg-amber-50 text-amber-800 border-amber-200" },
};

export function AdvisorLogsPanel({ showToast, onRequestDelete }: Props) {
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState({
    totalChats: 0,
    totalMessages: 0,
    deniedCount: 0,
    missingDestCount: 0,
  });
  const [rows, setRows] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (search.trim()) qs.set("q", search.trim());
      const res = await fetch(`/api/admin/advisor-logs?${qs.toString()}`, {
        cache: "no-store",
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Failed to load AI conversations", "error");
        return;
      }
      if (d?.stats) setStats(d.stats);
      const list = Array.isArray(d?.conversations) ? d.conversations : [];
      setRows(list);
      if (selected) {
        const refreshed = list.find((c: any) => c._id === selected._id) || null;
        setSelected(refreshed);
      } else if (list.length > 0) {
        setSelected(list[0]);
      }
    } catch {
      showToast("Network error loading AI conversations", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleDelete = (conv: any) => {
    onRequestDelete(`AI chat (${conv.userName || "Guest"})`, async () => {
      try {
        const res = await fetch(`/api/admin/advisor-logs?id=${conv._id}`, {
          method: "DELETE",
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(d?.error || "Could not delete conversation", "error");
          return;
        }
        showToast("Conversation deleted");
        if (selected?._id === conv._id) setSelected(null);
        await load(true);
      } catch {
        showToast("Network error deleting conversation", "error");
      }
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-navy">
            <FontAwesomeIcon icon={faWandMagicSparkles} className="h-5 w-5 text-primary" aria-hidden="true" />
            AI Conversations
          </h1>
          <p className="text-xs text-muted">
            Every visitor chat with NIMO AI Tour Advisor — review transcripts, missing destinations &amp; denied queries.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-4 text-xs font-bold text-navy hover:bg-peach hover:text-primary"
        >
          <FontAwesomeIcon icon={faRotate} className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total Chats", value: stats.totalChats, icon: faComments, cls: "bg-peach text-primary" },
          { label: "Total Messages", value: stats.totalMessages, icon: faMessage, cls: "bg-indigo-50 text-indigo-600" },
          { label: "Missing Destinations", value: stats.missingDestCount, icon: faLocationDot, cls: "bg-blue-50 text-blue-600" },
          { label: "Off-Topic Denied", value: stats.deniedCount, icon: faBan, cls: "bg-amber-50 text-amber-700" },
        ].map((k) => (
          <div key={k.label} className="card-vt flex items-center justify-between gap-2 p-4">
            <div>
              <p className="text-[11px] font-medium text-muted">{k.label}</p>
              <p className="mt-0.5 text-2xl font-extrabold text-navy">{k.value}</p>
            </div>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${k.cls}`}>
              <FontAwesomeIcon icon={k.icon} className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="card-vt flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All Chats" },
            { id: "in-scope", label: "In-Scope" },
            { id: "not-found", label: "Missing Dest." },
            { id: "denied", label: "Denied" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={`min-h-[34px] rounded-full px-3.5 text-xs font-bold transition ${
                statusFilter === t.id
                  ? "bg-navy text-white"
                  : "bg-[#f3f5fa] text-gray-700 hover:bg-peach hover:text-primary"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
          className="flex min-w-[220px] flex-1 items-center gap-2 sm:max-w-xs"
        >
          <div className="relative flex-1">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats, email, place..."
              className="min-h-[36px] w-full rounded-full border border-[#e3e6ee] bg-[#f8f9fc] pl-8 pr-3 text-xs outline-none focus:border-primary focus:bg-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[36px] rounded-full bg-primary px-3.5 text-xs font-bold text-white hover:bg-primary-hover"
          >
            Go
          </button>
        </form>
      </div>

      {/* Split Conversation List + Transcript Viewer */}
      {loading ? (
        <div className="card-vt p-8">
          <TravelLoader compact label="Loading AI conversations..." />
        </div>
      ) : rows.length === 0 ? (
        <div className="card-vt p-10 text-center text-xs text-muted">
          No AI conversations recorded yet matching this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* List */}
          <div className="card-vt max-h-[600px] divide-y divide-[#f0f2f7] overflow-y-auto lg:col-span-5">
            {rows.map((c) => {
              const active = selected?._id === c._id;
              const badge = STATUS_META[c.lastStatus] || STATUS_META["in-scope"];
              return (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => setSelected(c)}
                  className={`block w-full p-4 text-left transition ${
                    active ? "bg-peach/50" : "hover:bg-[#f8f9fc]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-navy">
                        {c.userName || "Guest Visitor"}
                        {c.userEmail && (
                          <span className="ml-1.5 font-normal text-muted">({c.userEmail})</span>
                        )}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-gray-600">
                        {c.lastMessage || "—"}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-muted">
                    <span>{Number(c.messageCount) || 0} msgs</span>
                    <span>{c.source === "advisor-page" ? "Full Screen" : "Drawer"}</span>
                    <code>{c.lastModel || "cached-db"}</code>
                    <span>
                      {c.updatedAt ? new Date(c.updatedAt).toLocaleString("en-IN") : ""}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Transcript Viewer */}
          <div className="card-vt flex max-h-[600px] flex-col overflow-hidden lg:col-span-7">
            {!selected ? (
              <div className="flex flex-1 items-center justify-center p-8 text-xs text-muted">
                Select a conversation to view its full transcript.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceef4] bg-[#f8f9fc] px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-navy">
                      {selected.userName || "Guest Visitor"}
                      {selected.userEmail ? ` · ${selected.userEmail}` : ""}
                    </p>
                    <p className="text-[11px] text-muted">
                      Session: <code className="text-[10px]">{selected.sessionId}</code> · Page:{" "}
                      <code>{selected.pagePath || "/"}</code>
                      {selected.requestedDestination
                        ? ` · Missing: ${selected.requestedDestination}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(selected)}
                    aria-label="Delete conversation"
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                    Delete
                  </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
                  {(Array.isArray(selected.messages) ? selected.messages : []).map(
                    (m: any, idx: number) => (
                      <div
                        key={`msg-${idx}`}
                        className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
                      >
                        <div
                          className={`max-w-[88%] rounded-2xl px-4 py-2.5 ${
                            m.role === "user"
                              ? "rounded-tr-sm bg-navy text-white"
                              : m.inScope === false
                              ? "rounded-tl-sm border border-amber-200 bg-amber-50 text-amber-900"
                              : "rounded-tl-sm border border-[#e6e9f2] bg-[#f7f8fc] text-navy"
                          }`}
                        >
                          <p className="whitespace-pre-line leading-relaxed">{m.content}</p>
                          {Array.isArray(m.packageTitles) && m.packageTitles.length > 0 && (
                            <p className="mt-1.5 text-[10px] font-semibold text-primary">
                              Shown: {m.packageTitles.join(" · ")}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[9px] opacity-65">
                            <span className="inline-flex items-center gap-1">
                              <FontAwesomeIcon icon={faClock} className="h-2.5 w-2.5" aria-hidden="true" />
                              {m.createdAt ? new Date(m.createdAt).toLocaleTimeString("en-IN") : ""}
                            </span>
                            {m.modelUsed && <code>{m.modelUsed}</code>}
                            {Number(m.latencyMs) > 0 && <span>{m.latencyMs}ms</span>}
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
