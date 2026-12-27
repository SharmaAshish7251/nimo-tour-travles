import mongoose from "mongoose";

export const BOOKING_STATUSES = new Set(["upcoming", "completed", "cancelled"]);
export const PAYMENT_STATUSES = new Set(["unpaid", "partial", "paid", "refunded"]);
export const ENQUIRY_STATUSES = new Set(["pending", "quoted", "approved", "converted", "closed"]);
export const USER_ROLES = new Set(["admin", "agent", "customer"]);
export const PACKAGE_STATUSES = new Set(["draft", "published", "archived"]);
export const ENQUIRY_SOURCES = new Set(["quick_enquiry", "package", "custom_trip", "contact"]);

export const PACKAGE_ALLOWED_FIELDS = [
  "title",
  "slug",
  "summary",
  "destinationSlug",
  "destinationName",
  "cityBreakdown",
  "routeSummary",
  "themes",
  "packageType",
  "hotelStarCategory",
  "isPremium",
  "isBestseller",
  "isOffer",
  "isPopular",
  "isSpecial",
  "freeCancellation",
  "discountPercent",
  "nights",
  "days",
  "basePricePerPerson",
  "originalPricePerPerson",
  "taxPercent",
  "coverImage",
  "gallery",
  "ratingAvg",
  "reviewCount",
  "counts",
  "highlights",
  "includes",
  "excludes",
  "termsAndConditions",
  "itineraryDays",
  "status",
] as const;

export const CUSTOM_TRIP_ALLOWED_FIELDS = [
  "isPublic",
  "name",
  "description",
  "startDate",
  "endDate",
  "totalDays",
  "pax",
  "stops",
  "days",
  "estimatedTotalBase",
  "sourcePackageId",
] as const;

export function isValidObjectId(id: unknown): id is string {
  return typeof id === "string" && mongoose.isValidObjectId(id) && /^[0-9a-fA-F]{24}$/.test(id);
}

export function isValidEmail(email: unknown): boolean {
  if (typeof email !== "string") return false;
  const trimmed = email.trim().toLowerCase();
  return trimmed.length >= 5 && trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function normalizeEmail(email: unknown): string {
  return String(email ?? "").trim().toLowerCase();
}

export function pickAllowedFields<T extends Record<string, unknown>>(
  source: unknown,
  allowed: readonly string[]
): Partial<T> {
  const out: Record<string, unknown> = {};
  if (!source || typeof source !== "object") return out as Partial<T>;
  const obj = source as Record<string, unknown>;
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) {
      out[key] = obj[key];
    }
  }
  return out as Partial<T>;
}

/**
 * Inspects file magic bytes to confirm actual image format (prevents MIME spoofing).
 */
export function detectImageMime(buffer: Buffer): { mime: string; ext: string } | null {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: ".png" };
  }

  // WebP: "RIFF"...."WEBP"
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }

  return null;
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
