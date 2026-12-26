"use client";

import { useApp } from "@/components/AppProvider";
import { formatPrice } from "@/lib/utils";

export function Price({ amount, className }: { amount: number; className?: string }) {
  const { currency } = useApp();
  return <span className={className}>{formatPrice(amount, currency)}</span>;
}
