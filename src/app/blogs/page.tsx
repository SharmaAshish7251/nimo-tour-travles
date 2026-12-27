import type { Metadata } from "next";
import { getBlogs } from "@/lib/queries";
import { buildPageMetadata } from "@/lib/seo";
import { BlogsClient } from "@/components/BlogsClient";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("blogs");
}

export default async function BlogsPage() {
  const blogs = await getBlogs();
  return <BlogsClient blogs={blogs} />;
}
