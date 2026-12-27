"use client";

import type { ReactNode } from "react";
import { PackagesClient } from "@/components/PackagesClient";
import { useLivePageConfig } from "@/lib/useLivePageConfig";
import type { PageConfigDTO, PageSectionConfig } from "@/lib/pageDefaults";

export function PackagesPageShell({
  initialPackages,
  initialDestination,
  initialTheme,
  initialQuery,
  pageConfig,
}: {
  initialPackages: any[];
  initialDestination?: string;
  initialTheme?: string;
  initialQuery?: string;
  pageConfig?: PageConfigDTO;
}) {
  const { orderedSections } = useLivePageConfig("packages", pageConfig);

  const renderSection = (sec: PageSectionConfig): ReactNode => {
    switch (sec.id) {
      case "packages-header":
        return (
          <section key={sec.id} className="relative overflow-hidden border-b border-[#eceef4] py-8">
            <img
              src={sec.image || "/images/figma/raw_18.png"}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
            />
            <div className="container-vt relative z-10 flex flex-wrap items-end justify-between gap-3">
              <div>
                {sec.badge && (
                  <span className="inline-block rounded-full bg-peach px-3 py-0.5 text-[11px] font-bold text-primary">
                    {sec.badge}
                  </span>
                )}
                <h1 className="mt-1.5 text-2xl font-extrabold text-navy sm:text-3xl">
                  {sec.title || "Explore All Tour Packages"}
                </h1>
                {sec.subtitle && <p className="mt-1 text-sm text-gray-600">{sec.subtitle}</p>}
              </div>
            </div>
          </section>
        );
      case "packages-grid":
        return (
          <PackagesClient
            key={sec.id}
            initialPackages={initialPackages}
            initialDestination={initialDestination}
            initialTheme={initialTheme}
            initialQuery={initialQuery}
          />
        );
      default:
        return null;
    }
  };

  return <div className="bg-white">{orderedSections.map((sec) => renderSection(sec))}</div>;
}
