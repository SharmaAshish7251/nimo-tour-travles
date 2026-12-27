"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faStar,
  faPenToSquare,
  faCopy,
  faEye,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { formatPrice, type CurrencyCode } from "@/lib/utils";
import { PackageEditorForm, type FullPackageDraft } from "./PackageEditorForm";

interface Props {
  packages: any[];
  currency: CurrencyCode;
  editorOpen: boolean;
  editorKey: number;
  editorMode: "create" | "edit";
  editorDraft: FullPackageDraft;
  saving: boolean;
  exportControls: ReactNode;
  onToggleCreate: () => void;
  onSave: (draft: FullPackageDraft) => void;
  onCancel: () => void;
  onEdit: (pkg: any) => void;
  onDuplicate: (pkg: any) => void;
  onDelete: (pkg: any) => void;
  onBulkUpdate?: (ids: string[], patch: { status?: string; isPopular?: boolean; isBestseller?: boolean }) => Promise<void>;
}

export function PackagesPanel({
  packages,
  currency,
  editorOpen,
  editorKey,
  editorMode,
  editorDraft,
  saving,
  exportControls,
  onToggleCreate,
  onSave,
  onCancel,
  onEdit,
  onDuplicate,
  onDelete,
  onBulkUpdate,
}: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState("published");
  const [bulkBusy, setBulkBusy] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Packages Catalog</h1>
          <p className="text-xs text-muted">{packages.length} holiday packages in MongoDB Atlas</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {exportControls}
          <button type="button" onClick={onToggleCreate} className="btn-primary text-xs">
            <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" />
            {editorOpen ? "Close Editor" : "Add Package"}
          </button>
        </div>
      </div>

      {editorOpen && (
        <PackageEditorForm
          key={editorKey}
          initialDraft={editorDraft}
          mode={editorMode}
          saving={saving}
          onSave={onSave}
          onCancel={onCancel}
        />
      )}

      {selectedIds.length > 0 && onBulkUpdate && (
        <div className="card-vt flex flex-wrap items-center justify-between gap-2 border border-primary/30 bg-peach/60 px-4 py-2.5 text-xs">
          <p className="font-bold text-navy">{selectedIds.length} package(s) selected</p>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              aria-label="Bulk package action"
              className="rounded-lg border border-[#e3e6ee] bg-white px-2.5 py-1.5 text-xs font-semibold text-navy"
            >
              <option value="published">Publish</option>
              <option value="draft">Move to Draft</option>
              <option value="archived">Archive</option>
              <option value="bestseller_on">Mark Bestseller</option>
              <option value="popular_on">Mark Popular</option>
            </select>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={async () => {
                setBulkBusy(true);
                try {
                  const patch =
                    bulkAction === "bestseller_on"
                      ? { isBestseller: true }
                      : bulkAction === "popular_on"
                      ? { isPopular: true }
                      : { status: bulkAction };
                  await onBulkUpdate(selectedIds, patch);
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

      <div className="card-vt overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b bg-[#f8f9fc] text-[11px] uppercase text-muted">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all packages"
                  checked={packages.length > 0 && packages.every((p) => selectedIds.includes(String(p._id)))}
                  onChange={(ev) => {
                    const allIds = packages.map((p) => String(p._id)).filter(Boolean);
                    setSelectedIds(ev.target.checked ? allIds : []);
                  }}
                  className="accent-primary"
                />
              </th>
              <th className="px-4 py-3">Package</th>
              <th className="px-4 py-3">Destination</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f0f2f7]">
            {packages.map((p) => {
              const id = String(p._id || "");
              return (
                <tr key={p.slug} className="hover:bg-peach/15">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${p.title}`}
                      checked={selectedIds.includes(id)}
                      onChange={(ev) => {
                        setSelectedIds((prev) =>
                          ev.target.checked ? [...prev, id] : prev.filter((x) => x !== id)
                        );
                      }}
                      className="accent-primary"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.coverImage || "/images/figma/raw_20.png"}
                        alt={p.title}
                        className="h-11 w-14 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-navy">{p.title}</p>
                        <p className="text-[11px] capitalize text-muted">
                          {p.packageType || "customizable"}
                          {p.status && p.status !== "published" ? ` · ${p.status}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{p.destinationName}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {p.nights}N/{p.days}D
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded bg-navy px-2 py-0.5 font-bold text-white">
                      <FontAwesomeIcon icon={faStar} className="h-2.5 w-2.5 text-[#f5b400]" aria-hidden="true" />
                      {p.ratingAvg ?? 4.5}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-extrabold text-primary">
                    {formatPrice(Number(p.basePricePerPerson) || 0, currency)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      className="mr-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} className="h-3 w-3" aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicate(p)}
                      title="Duplicate as Draft"
                      className="mr-3 inline-flex items-center gap-1 font-semibold text-gray-600 hover:text-navy"
                    >
                      <FontAwesomeIcon icon={faCopy} className="h-3 w-3" aria-hidden="true" /> Copy
                    </button>
                    <Link
                      href={`/packages/${p.slug}`}
                      className="mr-3 inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                    >
                      <FontAwesomeIcon icon={faEye} className="h-3 w-3" aria-hidden="true" /> View
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(p)}
                      aria-label={`Delete ${p.title}`}
                      className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {packages.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-muted">
                  No packages match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
