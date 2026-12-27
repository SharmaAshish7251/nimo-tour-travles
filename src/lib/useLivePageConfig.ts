"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getDefaultPageConfig,
  type PageConfigDTO,
  type PageSectionConfig,
} from "@/lib/pageDefaults";

export function useLivePageConfig(slug: string, initial?: PageConfigDTO) {
  const [liveDraft, setLiveDraft] = useState<PageConfigDTO | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (
        event.data?.type === "NIMO_PAGE_DRAFT" &&
        event.data?.slug === slug &&
        event.data?.config
      ) {
        setLiveDraft(event.data.config as PageConfigDTO);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [slug]);

  const config = useMemo<PageConfigDTO>(
    () => liveDraft ?? initial ?? getDefaultPageConfig(slug),
    [liveDraft, initial, slug]
  );

  const orderedSections = useMemo<PageSectionConfig[]>(() => {
    const list = Array.isArray(config?.sections) ? config.sections : [];
    return [...list]
      .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0))
      .filter((s) => s?.enabled !== false);
  }, [config?.sections]);

  return { config, orderedSections };
}
