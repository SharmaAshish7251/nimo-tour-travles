import type { Metadata } from "next";
import { getPageConfig } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";
import { AboutClient } from "@/components/AboutClient";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("about");
}

export default async function AboutPage() {
  const pageConfig = await getPageConfig("about");
  return <AboutClient pageConfig={pageConfig} />;
}
