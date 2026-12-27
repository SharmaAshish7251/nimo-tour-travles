"use client";

import type { ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash } from "@fortawesome/free-solid-svg-icons";

interface Props {
  users: any[];
  currentUserId?: string;
  isAdmin: boolean;
  exportControls: ReactNode;
  onUpdateRole: (userId: string, role: string) => void;
  onDeleteUser: (user: any) => void;
}

export function UsersPanel({
  users,
  currentUserId,
  isAdmin,
  exportControls,
  onUpdateRole,
  onDeleteUser,
}: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy">Users &amp; Travel Agents ({users.length})</h1>
        {exportControls}
      </div>
      <div className="card-vt overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b bg-[#f8f9fc] text-[11px] uppercase text-muted">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">Phone</th>
              <th className="px-5 py-3">Role</th>
              {isAdmin && <th className="px-5 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f0f2f7]">
            {users.map((u) => (
              <tr key={u._id || u.email}>
                <td className="px-5 py-3.5 font-bold text-navy">{u.name}</td>
                <td className="px-5 py-3.5 text-gray-600">{u.email}</td>
                <td className="px-5 py-3.5 text-gray-600">{u.phone || "—"}</td>
                <td className="px-5 py-3.5">
                  {u._id && isAdmin ? (
                    <select
                      aria-label={`Role for ${u.name}`}
                      value={u.role}
                      onChange={(e) => onUpdateRole(u._id, e.target.value)}
                      className="rounded-full border border-[#e3e6ee] bg-white px-3 py-1 text-[11px] font-bold uppercase text-navy"
                    >
                      <option value="customer">Customer</option>
                      <option value="agent">Agent</option>
                      <option value="admin">Admin</option>
                    </select>
                  ) : (
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                        u.role === "admin"
                          ? "bg-navy text-white"
                          : u.role === "agent"
                          ? "bg-peach text-primary"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {u.role}
                    </span>
                  )}
                </td>
                {isAdmin && (
                  <td className="px-5 py-3.5 text-right">
                    {u._id && String(u._id) !== String(currentUserId) ? (
                      <button
                        type="button"
                        aria-label={`Delete user ${u.email}`}
                        onClick={() => onDeleteUser(u)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="text-[10px] font-semibold text-muted">You</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 5 : 4} className="px-5 py-10 text-center text-muted">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
