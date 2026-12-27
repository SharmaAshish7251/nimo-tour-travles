import type { Metadata } from "next";
import { getHomeData, getPageConfig } from "@/lib/queries";
import { buildOrganizationJsonLd, buildPageMetadata } from "@/lib/seo";
import { HomeClient } from "@/components/HomeClient";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("home");
}

export default async function HomePage() {
  const [data, pageConfig] = await Promise.all([getHomeData(), getPageConfig("home")]);
  return (
    <>
      <JsonLd data={buildOrganizationJsonLd(pageConfig)} />
      <HomeClient data={data} pageConfig={pageConfig} />
    </>
  );
}
