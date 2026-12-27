import type { Metadata } from "next";
import { getPlannerCatalog } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";
import { PlanTripClient } from "@/components/PlanTripClient";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("plan-trip");
}

export default async function PlanTripPage() {
  const catalog = await getPlannerCatalog();
  return <PlanTripClient catalog={catalog} />;
}
