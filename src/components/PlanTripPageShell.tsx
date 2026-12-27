"use client";

import type { ReactNode } from "react";
import { PlanTripClient } from "@/components/PlanTripClient";
import { useLivePageConfig } from "@/lib/useLivePageConfig";
import type { PageConfigDTO, PageSectionConfig } from "@/lib/pageDefaults";

export function PlanTripPageShell({
  catalog,
  pageConfig,
}: {
  catalog: any;
  pageConfig?: PageConfigDTO;
}) {
  const { orderedSections } = useLivePageConfig("plan-trip", pageConfig);

  const renderSection = (sec: PageSectionConfig): ReactNode => {
    switch (sec.id) {
      case "planner-hero":
        return (
          <section key={sec.id} className="hero-wash border-b border-[#eceef4] py-6">
            <div className="container-vt">
              {sec.badge && (
                <span className="inline-block rounded-full bg-peach px-3 py-0.5 text-[11px] font-bold text-primary">
                  {sec.badge}
                </span>
              )}
              <h1 className="mt-1 text-2xl font-extrabold text-navy sm:text-3xl">
                {sec.title || "Plan Your Trip"}
              </h1>
              {sec.subtitle && <p className="mt-0.5 text-sm text-gray-600">{sec.subtitle}</p>}
            </div>
          </section>
        );
      case "planner-builder":
        return <PlanTripClient key={sec.id} catalog={catalog} />;
      default:
        return null;
    }
  };

  return <div className="bg-white">{orderedSections.map((sec) => renderSection(sec))}</div>;
}
