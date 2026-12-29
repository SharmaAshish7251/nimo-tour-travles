"use client";

import { useEffect, useState } from "react";

let cachedNumber: string | null = null;

export function useWhatsAppNumber(): string {
  const [wa, setWa] = useState<string>(cachedNumber ?? "");

  useEffect(() => {
    let active = true;
    fetch("/api/settings/pricing")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        const next = String(d?.whatsappNumber ?? "").trim();
        cachedNumber = next;
        setWa(next);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return wa;
}
