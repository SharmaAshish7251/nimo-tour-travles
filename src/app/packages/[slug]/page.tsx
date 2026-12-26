import { getPackageBySlug } from "@/lib/queries";
import { PackageDetailClient } from "@/components/PackageDetailClient";

export const revalidate = 60;

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { pkg, reviews } = await getPackageBySlug(slug);
  return <PackageDetailClient pkg={pkg} reviews={reviews} />;
}
