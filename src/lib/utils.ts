import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type CurrencyCode = "INR" | "USD" | "AED" | "EUR" | "GBP";

export const EXCHANGE_RATES: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 0.012,
  AED: 0.044,
  EUR: 0.011,
  GBP: 0.0094,
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  INR: "₹",
  USD: "$",
  AED: "AED ",
  EUR: "€",
  GBP: "£",
};

export function formatPrice(
  amountInBaseINR: number,
  currency: CurrencyCode = "INR"
): string {
  const rate = EXCHANGE_RATES[currency] ?? 1;
  const converted = Math.round(amountInBaseINR * rate);
  const symbol = CURRENCY_SYMBOLS[currency] ?? "₹";
  return `${symbol}${converted.toLocaleString("en-IN")}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function generateRef(prefix: "BK" | "ENQ" | "TRIP"): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const tag = Date.now().toString(36).slice(-3).toUpperCase();
  return `VT-${prefix}-${num}${tag}`;
}
