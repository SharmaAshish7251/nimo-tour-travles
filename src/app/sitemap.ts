import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { Package, Blog } from "@/models";
import { getAllPageConfigs } from "@/lib/queries";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [];

  try {
    const pages = await getAllPageConfigs();
    for (const p of pages) {
      if (p?.isPublished !== false && p?.seo?.robotsIndex !== false) {
        entries.push({
          url: `${baseUrl}${p.path === "/" ? "" : p.path}`,
          lastModified: now,
          changeFrequency: p.slug === "home" || p.slug === "packages" ? "daily" : "weekly",
          priority: p.slug === "home" ? 1.0 : p.slug === "packages" || p.slug === "plan-trip" ? 0.9 : 0.7,
        });
      }
    }
  } catch {
    entries.push({ url: baseUrl, lastModified: now, changeFrequency: "daily", priority: 1.0 });
  }

  try {
    await connectDB();
    const [packages, blogs] = await Promise.all([
      Package.find({ status: "published" }).select("slug updatedAt").lean(),
      Blog.find({ status: "published" }).select("slug updatedAt").lean(),
    ]);
    for (const pkg of packages as any[]) {
      if (pkg?.slug) {
        entries.push({
          url: `${baseUrl}/packages/${pkg.slug}`,
          lastModified: pkg?.updatedAt ? new Date(pkg.updatedAt) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
    }
    for (const b of blogs as any[]) {
      if (b?.slug) {
        entries.push({
          url: `${baseUrl}/blogs/${b.slug}`,
          lastModified: b?.updatedAt ? new Date(b.updatedAt) : now,
          changeFrequency: "monthly",
          priority: 0.6,
        });
      }
    }
  } catch {
    // Gracefully skip dynamic DB items if DB unreachable during build
  }

  return entries;
}
