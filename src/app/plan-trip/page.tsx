import type { Metadata } from "next";
import { getPageConfig, getPlannerCatalog } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";
import { PlanTripPageShell } from "@/components/PlanTripPageShell";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("plan-trip");
}

export default async function PlanTripPage() {
  const [catalog, pageConfig] = await Promise.all([
    getPlannerCatalog(),
    getPageConfig("plan-trip"),
  ]);
  return <PlanTripPageShell catalog={catalog} pageConfig={pageConfig} />;
}
