import type { Metadata } from "next";
import { getPackageBySlug } from "@/lib/queries";
import { buildPackageJsonLd } from "@/lib/seo";
import { PackageDetailClient } from "@/components/PackageDetailClient";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { pkg } = await getPackageBySlug(slug);
  if (!pkg) {
    return { title: "Package Not Found — NIMO-Travels" };
  }
  const title = `${pkg.title} (${pkg.nights}N/${pkg.days}D) — NIMO-Travels`;
  const description =
    pkg.summary ||
    `Book ${pkg.title} starting at INR ${Number(pkg.basePricePerPerson) || 0} per person with verified stays and guided tours.`;
  const image = pkg.coverImage || "/images/figma/raw_20.png";
  return {
    title,
    description,
    openGraph: { title, description, type: "website", images: [{ url: image }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { pkg, reviews } = await getPackageBySlug(slug);
  return (
    <>
      <JsonLd data={buildPackageJsonLd(pkg)} />
      <PackageDetailClient pkg={pkg} reviews={reviews} />
    </>
  );
}
