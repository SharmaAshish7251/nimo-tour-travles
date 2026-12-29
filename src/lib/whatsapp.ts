export function cleanWhatsAppDigits(raw: unknown): string {
  return String(raw ?? "").replace(/[^\d]/g, "");
}

export function buildWhatsAppUrl(phone: unknown, message = ""): string {
  const digits = cleanWhatsAppDigits(phone);
  if (digits.length < 8) return "";
  const text = String(message ?? "").trim();
  return text
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${digits}`;
}

export function formatPackageWhatsAppMessage(params: {
  title?: string;
  nights?: number;
  days?: number;
  priceText?: string;
  url?: string;
}): string {
  const title = String(params?.title ?? "holiday package").trim();
  const duration =
    params?.nights && params?.days
      ? ` (${params.nights}N/${params.days}D)`
      : "";
  const price = params?.priceText ? `, starting at ${params.priceText}/person` : "";
  const link = params?.url ? `\n${params.url}` : "";
  return `Hi NIMO-Travels! I'd like details and availability for "${title}"${duration}${price}.${link}`;
}

export function formatClientWhatsAppMessage(params: {
  customerName?: string;
  kind: "enquiry" | "booking";
  referenceCode?: string;
  title?: string;
  status?: string;
}): string {
  const name = String(params?.customerName ?? "there").trim() || "there";
  const ref = String(params?.referenceCode ?? "").trim();
  const trip = String(params?.title ?? "your trip").trim();
  const statusPart = params?.status ? ` (current status: ${params.status})` : "";
  return `Hi ${name}, regarding your NIMO-Travels ${params.kind}${ref ? ` ${ref}` : ""} for "${trip}"${statusPart}. How can we assist you further?`;
}
