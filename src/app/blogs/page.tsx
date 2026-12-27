import type { Metadata } from "next";
import { getBlogs, getPageConfig } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";
import { BlogsClient } from "@/components/BlogsClient";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("blogs");
}

export default async function BlogsPage() {
  const [blogs, pageConfig] = await Promise.all([getBlogs(), getPageConfig("blogs")]);
  return <BlogsClient blogs={blogs} pageConfig={pageConfig} />;
}
