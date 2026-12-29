"use client";

import { useState, type DragEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faXmark,
  faGripVertical,
  faArrowUp,
  faArrowDown,
  faEye,
  faEyeSlash,
  faFloppyDisk,
  faRotateLeft,
  faSliders,
} from "@fortawesome/free-solid-svg-icons";
import {
  INSIGHT_LABELS,
  KPI_LABELS,
  SIDEBAR_GROUP_LABELS,
  WIDGET_LABELS,
  type AdminLayoutConfig,
  type OrderedToggleItem,
  type SidebarGroupId,
} from "@/lib/adminLayoutDefaults";

interface Props {
  open: boolean;
  layout: AdminLayoutConfig;
  itemLabels: Record<string, string>;
  saving: boolean;
  onChange: (next: AdminLayoutConfig) => void;
  onSave: () => void;
  onReset: () => void;
  onClose: () => void;
}

function reorderArray<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

export function CustomizeDashboardDrawer({
  open,
  layout,
  itemLabels,
  saving,
  onChange,
  onSave,
  onReset,
  onClose,
}: Props) {
  const [tab, setTab] = useState<"widgets" | "cards" | "sidebar">("widgets");
  const [dragKey, setDragKey] = useState<{ list: string; index: number } | null>(null);

  if (!open) return null;

  const renderToggleList = <T extends string>(
    listName: string,
    items: OrderedToggleItem<T>[],
    labels: Record<T, string>,
    onUpdate: (next: OrderedToggleItem<T>[]) => void
  ) => (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div
          key={item.id}
          draggable
          onDragStart={() => setDragKey({ list: listName, index: idx })}
          onDragOver={(e: DragEvent) => e.preventDefault()}
          onDrop={() => {
            if (!dragKey || dragKey.list !== listName) return;
            onUpdate(reorderArray(items, dragKey.index, idx));
            setDragKey(null);
          }}
          onDragEnd={() => setDragKey(null)}
          className={`flex min-h-[46px] cursor-grab items-center gap-2 rounded-xl border px-3 py-2 text-xs transition active:cursor-grabbing ${
            item.enabled
              ? "border-[#e3e6ee] bg-white hover:border-primary/40"
              : "border-dashed border-[#d8dce8] bg-[#f8f9fc] opacity-65"
          }`}
        >
          <FontAwesomeIcon
            icon={faGripVertical}
            className="h-3.5 w-3.5 shrink-0 text-gray-400"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate font-bold text-navy">
            {labels[item.id] ?? item.id}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={idx === 0}
              aria-label={`Move ${labels[item.id]} up`}
              onClick={() => onUpdate(reorderArray(items, idx, idx - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#eceef4] text-muted hover:text-navy disabled:opacity-30"
            >
              <FontAwesomeIcon icon={faArrowUp} className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={idx === items.length - 1}
              aria-label={`Move ${labels[item.id]} down`}
              onClick={() => onUpdate(reorderArray(items, idx, idx + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#eceef4] text-muted hover:text-navy disabled:opacity-30"
            >
              <FontAwesomeIcon icon={faArrowDown} className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={item.enabled ? `Hide ${labels[item.id]}` : `Show ${labels[item.id]}`}
              onClick={() =>
                onUpdate(
                  items.map((it) =>
                    it.id === item.id ? { ...it, enabled: !it.enabled } : it
                  )
                )
              }
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                item.enabled
                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "bg-[#f1f3f9] text-muted hover:text-navy"
              }`}
            >
              <FontAwesomeIcon
                icon={item.enabled ? faEye : faEyeSlash}
                className="h-3 w-3"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-label="Customize Admin Layout"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#eceef4] bg-navy px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
              <FontAwesomeIcon icon={faSliders} className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold">Customize &amp; Reorder</h2>
              <p className="text-[11px] text-white/65">
                Drag items or use arrows — previews live!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customize drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"
          >
            <FontAwesomeIcon icon={faXmark} className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-[#eceef4] bg-[#f8f9fc] p-1 text-xs font-bold">
          {(
            [
              { id: "widgets", label: "Sections" },
              { id: "cards", label: "KPI & Cards" },
              { id: "sidebar", label: "Sidebar" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[36px] rounded-xl transition ${
                tab === t.id ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {tab === "widgets" && (
            <>
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                  Dashboard Sections Order &amp; Visibility
                </p>
                {renderToggleList(
                  "widgets",
                  layout.dashboardWidgets,
                  WIDGET_LABELS,
                  (next) => onChange({ ...layout, dashboardWidgets: next })
                )}
              </div>

              <div className="space-y-3 rounded-2xl border border-[#eceef4] bg-[#fafbfe] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy">
                  Defaults &amp; Density
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-bold text-navy">Default Date Range</span>
                    <select
                      value={layout.defaultDateRange}
                      onChange={(e) =>
                        onChange({
                          ...layout,
                          defaultDateRange: e.target.value as AdminLayoutConfig["defaultDateRange"],
                        })
                      }
                      className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] bg-white px-2.5 outline-none focus:border-primary"
                    >
                      <option value="all">All Time</option>
                      <option value="30d">30 Days</option>
                      <option value="90d">90 Days</option>
                      <option value="ytd">This Year</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-navy">Default Feed Tab</span>
                    <select
                      value={layout.defaultFeedTab}
                      onChange={(e) =>
                        onChange({
                          ...layout,
                          defaultFeedTab: e.target.value as AdminLayoutConfig["defaultFeedTab"],
                        })
                      }
                      className="min-h-[38px] w-full rounded-xl border border-[#e3e6ee] bg-white px-2.5 outline-none focus:border-primary"
                    >
                      <option value="bookings">Active Bookings</option>
                      <option value="enquiries">Recent Enquiries</option>
                      <option value="alerts">Urgent Alerts</option>
                    </select>
                  </label>
                </div>
                <label className="flex cursor-pointer items-center gap-2 pt-1 font-bold text-navy">
                  <input
                    type="checkbox"
                    checked={layout.compactMode}
                    onChange={(e) =>
                      onChange({ ...layout, compactMode: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#eb662b]"
                  />
                  Compact spacing mode
                </label>
              </div>
            </>
          )}

          {tab === "cards" && (
            <>
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                  KPI Cards Order &amp; Visibility
                </p>
                {renderToggleList("kpis", layout.kpiOrder, KPI_LABELS, (next) =>
                  onChange({ ...layout, kpiOrder: next })
                )}
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                  Middle Insight Cards Order &amp; Visibility
                </p>
                {renderToggleList(
                  "insights",
                  layout.insightOrder,
                  INSIGHT_LABELS,
                  (next) => onChange({ ...layout, insightOrder: next })
                )}
              </div>
            </>
          )}

          {tab === "sidebar" && (
            <div className="space-y-4">
              <p className="text-[11px] text-muted">
                Drag or use arrows to reorder sidebar groups and the navigation items inside each group.
              </p>
              {layout.sidebarGroups.map((gid, gIdx) => {
                const items = Array.isArray(layout.sidebarItemOrder[gid])
                  ? layout.sidebarItemOrder[gid]
                  : [];
                return (
                  <div
                    key={gid}
                    draggable
                    onDragStart={() => setDragKey({ list: "groups", index: gIdx })}
                    onDragOver={(e: DragEvent) => e.preventDefault()}
                    onDrop={() => {
                      if (!dragKey || dragKey.list !== "groups") return;
                      onChange({
                        ...layout,
                        sidebarGroups: reorderArray(layout.sidebarGroups, dragKey.index, gIdx),
                      });
                      setDragKey(null);
                    }}
                    onDragEnd={() => setDragKey(null)}
                    className="space-y-2 rounded-2xl border border-[#e6e9f2] bg-[#fafbfe] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-extrabold uppercase tracking-wider text-navy">
                        <FontAwesomeIcon
                          icon={faGripVertical}
                          className="h-3 w-3 cursor-grab text-gray-400"
                          aria-hidden="true"
                        />
                        {SIDEBAR_GROUP_LABELS[gid] || gid}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={gIdx === 0}
                          aria-label={`Move ${SIDEBAR_GROUP_LABELS[gid]} group up`}
                          onClick={() =>
                            onChange({
                              ...layout,
                              sidebarGroups: reorderArray(layout.sidebarGroups, gIdx, gIdx - 1),
                            })
                          }
                          className="flex h-6 w-6 items-center justify-center rounded border border-[#e3e6ee] bg-white text-muted hover:text-navy disabled:opacity-30"
                        >
                          <FontAwesomeIcon icon={faArrowUp} className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={gIdx === layout.sidebarGroups.length - 1}
                          aria-label={`Move ${SIDEBAR_GROUP_LABELS[gid]} group down`}
                          onClick={() =>
                            onChange({
                              ...layout,
                              sidebarGroups: reorderArray(layout.sidebarGroups, gIdx, gIdx + 1),
                            })
                          }
                          className="flex h-6 w-6 items-center justify-center rounded border border-[#e3e6ee] bg-white text-muted hover:text-navy disabled:opacity-30"
                        >
                          <FontAwesomeIcon icon={faArrowDown} className="h-2.5 w-2.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {items.length > 1 && (
                      <div className="space-y-1.5 pl-2">
                        {items.map((itemId, iIdx) => (
                          <div
                            key={itemId}
                            className="flex min-h-[34px] items-center justify-between rounded-lg border border-[#e6e9f2] bg-white px-2.5 py-1"
                          >
                            <span className="truncate font-semibold text-gray-700">
                              {itemLabels[itemId] || itemId}
                            </span>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                disabled={iIdx === 0}
                                aria-label={`Move ${itemLabels[itemId] || itemId} up`}
                                onClick={() =>
                                  onChange({
                                    ...layout,
                                    sidebarItemOrder: {
                                      ...layout.sidebarItemOrder,
                                      [gid]: reorderArray(items, iIdx, iIdx - 1),
                                    } as Record<SidebarGroupId, string[]>,
                                  })
                                }
                                className="flex h-6 w-6 items-center justify-center rounded border border-[#eceef4] text-muted hover:text-navy disabled:opacity-30"
                              >
                                <FontAwesomeIcon icon={faArrowUp} className="h-2.5 w-2.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={iIdx === items.length - 1}
                                aria-label={`Move ${itemLabels[itemId] || itemId} down`}
                                onClick={() =>
                                  onChange({
                                    ...layout,
                                    sidebarItemOrder: {
                                      ...layout.sidebarItemOrder,
                                      [gid]: reorderArray(items, iIdx, iIdx + 1),
                                    } as Record<SidebarGroupId, string[]>,
                                  })
                                }
                                className="flex h-6 w-6 items-center justify-center rounded border border-[#eceef4] text-muted hover:text-navy disabled:opacity-30"
                              >
                                <FontAwesomeIcon icon={faArrowDown} className="h-2.5 w-2.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eceef4] bg-[#f8f9fc] px-5 py-3.5">
          <button
            type="button"
            disabled={saving}
            onClick={onReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-4 text-xs font-bold text-navy hover:bg-[#f0f2f7] disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faRotateLeft} className="h-3 w-3" aria-hidden="true" />
            Reset Default
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="btn-primary min-h-[40px] text-xs disabled:opacity-60"
          >
            <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Saving..." : "Save Layout"}
          </button>
        </div>
      </aside>
    </div>
  );
}
