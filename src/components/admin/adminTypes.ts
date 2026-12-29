export type AdminSection =
  | "dashboard"
  | "enquiries"
  | "bookings"
  | "advisor"
  | "packages"
  | "catalog"
  | "destinations"
  | "media"
  | "pages"
  | "layout"
  | "cms"
  | "instagram"
  | "reviews"
  | "users"
  | "settings"
  | "profile";

export const ENQUIRY_STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  quoted: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-indigo-50 text-indigo-700 border-indigo-200",
  converted: "bg-green-50 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
};

export const PAYMENT_STATUS_STYLE: Record<string, string> = {
  paid: "bg-green-50 text-green-700 border-green-200",
  partial: "bg-amber-50 text-amber-700 border-amber-200",
  unpaid: "bg-red-50 text-red-700 border-red-200",
  refunded: "bg-gray-100 text-gray-600 border-gray-200",
};

export const BOOKING_STATUS_STYLE: Record<string, string> = {
  upcoming: "bg-blue-50 text-blue-700",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
};

export const KANBAN_STAGES = ["pending", "quoted", "approved", "converted"] as const;
export type KanbanStage = (typeof KANBAN_STAGES)[number];

export function extractDateKey(record: any): string {
  const raw = record?.startDate || record?.createdAt || "";
  if (!raw) return "";
  const s = String(raw);
  const isoMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}
