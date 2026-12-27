import type { Metadata } from "next";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faStar, faShareNodes } from "@fortawesome/free-solid-svg-icons";
import { getBlogs, getPackagesList } from "@/lib/queries";
import { buildBlogJsonLd } from "@/lib/seo";
import { Price } from "@/components/Price";
import { JsonLd } from "@/components/JsonLd";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const blogs = await getBlogs();
  const safeBlogs = Array.isArray(blogs) ? blogs : [];
  const blog: any = safeBlogs.find((b: any) => b.slug === slug) ?? safeBlogs[0];
  if (!blog) return { title: "Travelog — NIMO-Travels" };
  const title = `${blog.title} — NIMO-Travels Travelog`;
  const description = blog.excerpt || blog.title;
  const image = blog.coverImage || "/images/figma/raw_11.png";
  return {
    title,
    description,
    openGraph: { title, description, type: "article", images: [{ url: image }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [blogs, packages] = await Promise.all([getBlogs(), getPackagesList({})]);
  const safeBlogs = Array.isArray(blogs) ? blogs : [];
  const blog = safeBlogs.find((b: any) => b.slug === slug) ?? safeBlogs[0];
  const trendingPkg = packages?.[0];

  if (!blog) {
    return (
      <div className="container-vt py-20 text-center">
        <p className="text-lg font-bold text-navy">Article not found</p>
        <Link href="/blogs" className="btn-primary mt-4">Back to Travelogs</Link>
      </div>
    );
  }

  return (
    <div className="bg-white pb-16">
      <JsonLd data={buildBlogJsonLd(blog)} />
      <section className="hero-wash border-b border-[#eceef4] py-10">
        <div className="container-vt">
          <p className="text-xs text-muted">
            <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
            <Link href="/blogs" className="hover:text-primary">Travelogs</Link> &gt;{" "}
            <strong className="text-navy">{blog.title}</strong>
          </p>
          <span className="mt-4 inline-block rounded-full bg-peach px-3 py-1 text-[11px] font-bold text-primary">
            {blog.category}
          </span>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="max-w-3xl text-3xl font-extrabold text-navy sm:text-4xl">{blog.title}</h1>
              <p className="mt-2 text-xs text-muted">
                {blog.authorName} • {blog.publishedAt} • {blog.readingTimeMin} min read
              </p>
            </div>
            <Link href="/blogs" className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e6ee] bg-white px-4 py-2 text-xs font-semibold text-navy hover:text-primary">
              <FontAwesomeIcon icon={faShareNodes} className="h-3.5 w-3.5" aria-hidden="true" /> All Articles
            </Link>
          </div>
          <img
            src={blog.coverImage || "/images/figma/raw_11.png"}
            alt={blog.title}
            className="mt-6 h-[320px] w-full rounded-3xl object-cover shadow-card md:h-[420px]"
          />
        </div>
      </section>

      {/* 2-Column Article + Sidebar matching Figma blog_detail.png */}
      <section className="container-vt mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <article className="space-y-5 text-sm leading-relaxed text-gray-700 lg:col-span-8">
          <p className="text-base font-medium text-navy">{blog.excerpt}</p>
          <p>{blog.content}</p>
          <div className="rounded-2xl border border-[#eceef4] bg-[#f8f9fc] p-6">
            <h2 className="text-lg font-bold text-navy">Quick Travel Highlights</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-gray-600">
              <li>Plan 4–6 days so you can balance iconic sights with slow local exploration.</li>
              <li>Pre-book airport transfers and popular skip-the-line passes inside your NIMO-Travels itinerary.</li>
              <li>Use our interactive Trip Planner to compare hotel options and get an instant custom quote.</li>
            </ul>
          </div>
        </article>

        {/* Sidebar: Trending Packages + Recent Posts */}
        <aside className="space-y-6 lg:col-span-4">
          {trendingPkg && (
            <div className="card-vt overflow-hidden">
              <div className="border-b border-[#f0f2f7] px-5 py-3.5">
                <h3 className="text-sm font-bold text-navy">Trending Packages</h3>
              </div>
              <div className="p-4">
                <div className="relative overflow-hidden rounded-2xl">
                  <img src={trendingPkg.coverImage} alt={trendingPkg.title} className="h-44 w-full object-cover" />
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-navy/85 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    <FontAwesomeIcon icon={faStar} className="h-2.5 w-2.5 text-[#f5b400]" aria-hidden="true" /> {trendingPkg.ratingAvg}
                  </span>
                </div>
                <h4 className="mt-3 text-sm font-bold text-navy">{trendingPkg.title}</h4>
                <p className="text-xs text-muted">{trendingPkg.nights}N/{trendingPkg.days}D • {trendingPkg.routeSummary}</p>
                <div className="mt-3 flex items-center justify-between">
                  <Price amount={trendingPkg.basePricePerPerson} className="text-base font-extrabold text-primary" />
                  <Link href={`/packages/${trendingPkg.slug}`} className="btn-primary px-4 py-1.5 text-xs">
                    View Package
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="card-vt p-5">
            <h3 className="mb-4 text-sm font-bold text-navy">Recent Posts</h3>
            <div className="space-y-4">
              {safeBlogs.map((item: any) => (
                <Link key={item.slug} href={`/blogs/${item.slug}`} className="flex items-center gap-3 group">
                  <img src={item.coverImage} alt={item.title} className="h-16 w-20 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted">{item.publishedAt}</p>
                    <p className="line-clamp-2 text-xs font-bold text-navy group-hover:text-primary">{item.title}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
