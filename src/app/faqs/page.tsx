import type { Metadata } from "next";
import { getFaqs, getPageConfig } from "@/lib/queries";
import { buildFaqJsonLd, buildPageMetadata } from "@/lib/seo";
import { FaqsClient } from "@/components/FaqsClient";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("faqs");
}

export default async function FaqsPage() {
  const [faqs, pageConfig] = await Promise.all([getFaqs(), getPageConfig("faqs")]);
  const intro = pageConfig?.sections?.[0];
  return (
    <>
      <JsonLd data={buildFaqJsonLd(faqs)} />
      {intro && intro.enabled === false ? null : (
        <FaqsClient faqs={faqs} />
      )}
    </>
  );
}
