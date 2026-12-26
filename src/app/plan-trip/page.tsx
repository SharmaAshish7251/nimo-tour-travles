import { getPlannerCatalog } from "@/lib/queries";
import { PlanTripClient } from "@/components/PlanTripClient";

export const revalidate = 300;

export default async function PlanTripPage() {
  const catalog = await getPlannerCatalog();
  return <PlanTripClient catalog={catalog} />;
}
