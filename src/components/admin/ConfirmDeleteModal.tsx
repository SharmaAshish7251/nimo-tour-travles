"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";

interface Props {
  label: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({ label, onCancel, onConfirm }: Props) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Confirm delete"
        className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <FontAwesomeIcon icon={faTriangleExclamation} className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-lg font-extrabold text-navy">Confirm Delete</h3>
        <p className="mt-1.5 text-xs text-gray-600">
          Are you sure you want to permanently delete <strong>{label}</strong>? This action cannot be undone.
        </p>
        <div className="mt-5 flex gap-2.5">
          <button type="button" onClick={onCancel} className="btn-outline flex-1 text-xs">
            Cancel
          </button>
          <button
            type="button"
            onClick={async () => {
              await onConfirm();
            }}
            className="flex-1 rounded-full bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
