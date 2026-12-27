import type { Metadata } from "next";
import { getPackagesList, getPageConfig } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";
import { PackagesPageShell } from "@/components/PackagesPageShell";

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
  const [packages, pageConfig] = await Promise.all([
    getPackagesList({}),
    getPageConfig("packages"),
  ]);
  return (
    <PackagesPageShell
      initialPackages={packages}
      initialDestination={sp.destination ?? ""}
      initialTheme={sp.theme ?? ""}
      initialQuery={sp.q ?? ""}
      pageConfig={pageConfig}
    />
  );
}
