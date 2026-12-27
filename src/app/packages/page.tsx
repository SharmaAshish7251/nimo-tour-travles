import type { Metadata } from "next";
import { getPackagesList } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";
import { PackagesClient } from "@/components/PackagesClient";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("packages");
}

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string; theme?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const packages = await getPackagesList({});
  return (
    <PackagesClient
      initialPackages={packages}
      initialDestination={sp.destination}
      initialTheme={sp.theme}
      initialQuery={sp.q}
    />
  );
}
