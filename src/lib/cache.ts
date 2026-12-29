import { revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  home: "vt-home",
  packages: "vt-packages",
  planner: "vt-planner",
  blogs: "vt-blogs",
  faqs: "vt-faqs",
  testimonials: "vt-testimonials",
  reviews: "vt-reviews",
  settings: "vt-settings",
  pages: "vt-pages",
  instagram: "vt-instagram",
} as const;

export const CACHE_TTL = {
  short: 60,       // 1 min for packages & reviews
  medium: 300,     // 5 min for home & planner catalog
  long: 3600,      // 1 hour for blogs, faqs, testimonials
} as const;

export const PUBLIC_CACHE_HEADER = "public, s-maxage=60, stale-while-revalidate=300";

export function revalidateCacheTags(tags: string[]) {
  for (const tag of tags ?? []) {
    try {
      revalidateTag(tag);
    } catch {
      // Safe no-op outside Next.js request context (e.g., CLI scripts)
    }
  }
}
