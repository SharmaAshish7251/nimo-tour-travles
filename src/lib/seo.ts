import type { Metadata } from "next";
import { getPageConfig } from "@/lib/queries";
import { getDefaultPageConfig, type PageConfigDTO } from "@/lib/pageDefaults";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export async function buildPageMetadata(slug: string): Promise<Metadata> {
  const def = getDefaultPageConfig(slug);
  let config: PageConfigDTO = def;
  try {
    config = await getPageConfig(slug);
  } catch {
    config = def;
  }

  const seo = config?.seo ?? def.seo;
  const title = seo.metaTitle || def.seo.metaTitle;
  const description = seo.metaDescription || def.seo.metaDescription;
  const keywords = (seo.keywords || "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const ogImage = seo.ogImage || def.seo.ogImage || "/images/figma/raw_18.png";

  return {
    title,
    description,
    keywords: keywords.length > 0 ? keywords : undefined,
    alternates: seo.canonicalUrl ? { canonical: seo.canonicalUrl } : undefined,
    robots: {
      index: seo.robotsIndex !== false,
      follow: seo.robotsFollow !== false,
    },
    openGraph: {
      title: seo.ogTitle || title,
      description: seo.ogDescription || description,
      type: "website",
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: seo.ogTitle || title,
      description: seo.ogDescription || description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export function buildOrganizationJsonLd(pageConfig?: PageConfigDTO) {
  const siteUrl = getSiteUrl();
  const type = pageConfig?.seo?.structuredDataType || "TravelAgency";
  return {
    "@context": "https://schema.org",
    "@type": type,
    name: "NIMO-Travels",
    url: siteUrl,
    logo: `${siteUrl}/svg/figma/logo_mark.svg`,
    description:
      pageConfig?.seo?.metaDescription ||
      "Tailor-made international holiday packages, custom trip planner, and seamless end-to-end travel concierge.",
    email: "info@nimotravels.com",
    telephone: "+91 12345 78901",
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.7",
      reviewCount: "2300",
    },
  };
}

export function buildPackageJsonLd(pkg: any) {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/packages/${pkg?.slug || ""}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "TouristTrip",
      name: pkg?.title || "Holiday Package",
      description: pkg?.summary || "",
      url,
      image: pkg?.coverImage || `${siteUrl}/images/figma/raw_20.png`,
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: Number(pkg?.basePricePerPerson) || 0,
        availability: "https://schema.org/InStock",
        url,
      },
      provider: {
        "@type": "TravelAgency",
        name: "NIMO-Travels",
        url: siteUrl,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: "Tour Packages", item: `${siteUrl}/packages` },
        { "@type": "ListItem", position: 3, name: pkg?.title || "Package", item: url },
      ],
    },
  ];
}

export function buildBlogJsonLd(blog: any) {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/blogs/${blog?.slug || ""}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: blog?.title || "Travel Guide",
      description: blog?.excerpt || "",
      image: blog?.coverImage || `${siteUrl}/images/figma/raw_11.png`,
      author: {
        "@type": "Person",
        name: blog?.authorName || "NIMO-Travels Editorial",
      },
      publisher: {
        "@type": "Organization",
        name: "NIMO-Travels",
        logo: { "@type": "ImageObject", url: `${siteUrl}/svg/figma/logo_mark.svg` },
      },
      datePublished: blog?.publishedAt || "",
      mainEntityOfPage: url,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: "Travelogs", item: `${siteUrl}/blogs` },
        { "@type": "ListItem", position: 3, name: blog?.title || "Article", item: url },
      ],
    },
  ];
}

export function buildFaqJsonLd(faqs: any[]) {
  const items = (Array.isArray(faqs) ? faqs : [])
    .filter((f) => f?.question && f?.answer)
    .map((f) => ({
      "@type": "Question",
      name: String(f.question),
      acceptedAnswer: {
        "@type": "Answer",
        text: String(f.answer),
      },
    }));

  if (items.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items,
  };
}
