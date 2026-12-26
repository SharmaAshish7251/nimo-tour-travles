import { getBlogs } from "@/lib/queries";
import { BlogsClient } from "@/components/BlogsClient";

export const revalidate = 3600;

export default async function BlogsPage() {
  const blogs = await getBlogs();
  return <BlogsClient blogs={blogs} />;
}
