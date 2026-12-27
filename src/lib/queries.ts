import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import { CACHE_TAGS, CACHE_TTL } from "@/lib/cache";
import {
  Destination,
  Theme,
  Package,
  Blog,
  Testimonial,
  Faq,
  Hotel,
  Activity,
  Transfer,
  Review,
  PageConfig,
} from "@/models";
import {
  DEFAULT_PAGES,
  getDefaultPageConfig,
  normalizePageConfig,
  type PageConfigDTO,
} from "@/lib/pageDefaults";
import {
  SEED_DESTINATIONS,
  SEED_THEMES,
  SEED_PACKAGES,
  SEED_BLOGS,
  SEED_TESTIMONIALS,
  SEED_FAQS,
  SEED_HOTELS,
  SEED_ACTIVITIES,
  SEED_TRANSFERS,
} from "@/data/seedData";

function serialize<T>(docs: T): T {
  return JSON.parse(JSON.stringify(docs));
}

export const getHomeData = unstable_cache(
  async () => {
    try {
      await connectDB();
      const [destinations, themes, packages, blogs, testimonials, activities] =
        await Promise.all([
          Destination.find().sort({ displayOrder: 1 }).lean(),
          Theme.find().sort({ displayOrder: 1 }).lean(),
          Package.find({ status: "published" }).sort({ createdAt: -1 }).lean(),
          Blog.find({ status: "published" }).limit(3).lean(),
          Testimonial.find({ isFeatured: true }).sort({ displayOrder: 1 }).lean(),
          Activity.find({ isPopular: true }).limit(6).lean(),
        ]);
      if (packages.length > 0) {
        return serialize({
          destinations,
          themes,
          packages,
          blogs,
          testimonials,
          activities,
        });
      }
    } catch {
      // Fallback to seed preview data when MongoDB is unreachable
    }
    return serialize({
      destinations: SEED_DESTINATIONS,
      themes: SEED_THEMES,
      packages: SEED_PACKAGES,
      blogs: SEED_BLOGS,
      testimonials: SEED_TESTIMONIALS,
      activities: SEED_ACTIVITIES,
    });
  },
  ["home-data"],
  { revalidate: CACHE_TTL.medium, tags: [CACHE_TAGS.home, CACHE_TAGS.packages, CACHE_TAGS.blogs, CACHE_TAGS.testimonials] }
);

const getAllPublishedPackages = unstable_cache(
  async (): Promise<typeof SEED_PACKAGES> => {
    try {
      await connectDB();
      const docs = await Package.find({ status: "published" }).lean();
      if (docs.length > 0) {
        return serialize(docs) as unknown as typeof SEED_PACKAGES;
      }
    } catch {}
    return serialize(SEED_PACKAGES);
  },
  ["all-published-packages"],
  { revalidate: CACHE_TTL.short, tags: [CACHE_TAGS.packages] }
);

export async function getPackagesList(filters?: {
  destination?: string;
  theme?: string;
  q?: string;
  sort?: string;
  stars?: number;
  maxPrice?: number;
  minNights?: number;
  maxNights?: number;
  packageType?: string;
  premium?: boolean;
}) {
  let list = [...(await getAllPublishedPackages())];

  if (filters?.destination) {
    const d = filters.destination.toLowerCase();
    list = list.filter(
      (p) =>
        (p?.destinationSlug ?? "").toLowerCase().includes(d) ||
        (p?.destinationName ?? "").toLowerCase().includes(d) ||
        (p?.cityBreakdown ?? []).some((c) => (c ?? "").toLowerCase().includes(d))
    );
  }
  if (filters?.theme) {
    const t = filters.theme.toLowerCase();
    list = list.filter((p) => (p?.themes ?? []).some((x) => (x ?? "").toLowerCase() === t));
  }
  if (filters?.q) {
    const q = filters.q.toLowerCase();
    list = list.filter(
      (p) =>
        (p?.title ?? "").toLowerCase().includes(q) ||
        (p?.destinationName ?? "").toLowerCase().includes(q) ||
        (p?.summary ?? "").toLowerCase().includes(q)
    );
  }
  if (filters?.stars) {
    list = list.filter((p) => (Number(p?.hotelStarCategory) || 0) >= filters.stars!);
  }
  if (filters?.maxPrice) {
    list = list.filter((p) => (Number(p?.basePricePerPerson) || 0) <= filters.maxPrice!);
  }
  if (filters?.minNights) {
    list = list.filter((p) => (Number(p?.nights) || 0) >= filters.minNights!);
  }
  if (filters?.maxNights) {
    list = list.filter((p) => (Number(p?.nights) || 0) <= filters.maxNights!);
  }
  if (filters?.packageType) {
    list = list.filter((p) => p?.packageType === filters.packageType);
  }
  if (filters?.premium) {
    list = list.filter((p) => Boolean(p?.isPremium));
  }

  if (filters?.sort === "price_asc") {
    list.sort((a, b) => (Number(a?.basePricePerPerson) || 0) - (Number(b?.basePricePerPerson) || 0));
  } else if (filters?.sort === "price_desc") {
    list.sort((a, b) => (Number(b?.basePricePerPerson) || 0) - (Number(a?.basePricePerPerson) || 0));
  } else if (filters?.sort === "rating") {
    list.sort((a, b) => (Number(b?.ratingAvg) || 0) - (Number(a?.ratingAvg) || 0));
  } else if (filters?.sort === "duration") {
    list.sort((a, b) => (Number(a?.nights) || 0) - (Number(b?.nights) || 0));
  }

  return list;
}

export const getPackageBySlug = unstable_cache(
  async (slug: string) => {
    try {
      await connectDB();
      const pkg = await Package.findOne({ slug }).lean();
      if (pkg) {
        const reviews = await Review.find({ packageSlug: slug, status: "approved" })
          .sort({ createdAt: -1 })
          .lean();
        return { pkg: serialize(pkg), reviews: serialize(reviews) };
      }
    } catch {}
    const fallback = SEED_PACKAGES.find((p) => p.slug === slug) || SEED_PACKAGES[0];
    return {
      pkg: serialize(fallback),
      reviews: [
        {
          _id: "r1",
          packageSlug: slug,
          authorName: "Ajay Khanna",
          rating: 5,
          title: "Best holiday experience!",
          comment: "Seamless airport pickup, gorgeous resorts, and super responsive 24×7 support.",
          createdAt: "2025-06-14",
        },
        {
          _id: "r2",
          packageSlug: slug,
          authorName: "Rebecca Smith",
          rating: 5,
          title: "Exceeded every expectation",
          comment: "Every day felt thoughtfully planned with the right balance of tours and downtime.",
          createdAt: "2025-06-08",
        },
      ],
    };
  },
  ["package-by-slug"],
  { revalidate: CACHE_TTL.short, tags: [CACHE_TAGS.packages, CACHE_TAGS.reviews] }
);

export const getPlannerCatalog = unstable_cache(
  async () => {
    try {
      await connectDB();
      const [hotels, activities, transfers, destinations] = await Promise.all([
        Hotel.find({ isActive: true }).lean(),
        Activity.find({ isActive: true }).lean(),
        Transfer.find().lean(),
        Destination.find().lean(),
      ]);
      if (hotels.length > 0) {
        return serialize({ hotels, activities, transfers, destinations });
      }
    } catch {}
    return serialize({
      hotels: SEED_HOTELS,
      activities: SEED_ACTIVITIES,
      transfers: SEED_TRANSFERS,
      destinations: SEED_DESTINATIONS,
    });
  },
  ["planner-catalog"],
  { revalidate: CACHE_TTL.medium, tags: [CACHE_TAGS.planner] }
);

export const getBlogs = unstable_cache(
  async () => {
    try {
      await connectDB();
      const docs = await Blog.find({ status: "published" }).lean();
      if (docs.length > 0) return serialize(docs);
    } catch {}
    return serialize(SEED_BLOGS);
  },
  ["blogs-list"],
  { revalidate: CACHE_TTL.long, tags: [CACHE_TAGS.blogs] }
);

export const getFaqs = unstable_cache(
  async () => {
    try {
      await connectDB();
      const docs = await Faq.find({ isActive: true }).sort({ displayOrder: 1 }).lean();
      if (docs.length > 0) return serialize(docs);
    } catch {}
    return serialize(SEED_FAQS);
  },
  ["faqs-list"],
  { revalidate: CACHE_TTL.long, tags: [CACHE_TAGS.faqs] }
);

export const getTestimonials = unstable_cache(
  async () => {
    try {
      await connectDB();
      const docs = await Testimonial.find().sort({ displayOrder: 1 }).lean();
      if (docs.length > 0) return serialize(docs);
    } catch {}
    return serialize(SEED_TESTIMONIALS);
  },
  ["testimonials-list"],
  { revalidate: CACHE_TTL.long, tags: [CACHE_TAGS.testimonials] }
);

export const getPageConfig = unstable_cache(
  async (slug: string): Promise<PageConfigDTO> => {
    const safeSlug = String(slug || "home").toLowerCase().trim();
    try {
      await connectDB();
      const doc = await PageConfig.findOne({ slug: safeSlug }).lean();
      if (doc) return serialize(normalizePageConfig(doc, safeSlug));
    } catch {}
    return serialize(getDefaultPageConfig(safeSlug));
  },
  ["page-config-by-slug"],
  { revalidate: CACHE_TTL.short, tags: [CACHE_TAGS.pages] }
);

export const getAllPageConfigs = unstable_cache(
  async (): Promise<PageConfigDTO[]> => {
    try {
      await connectDB();
      const docs = await PageConfig.find().lean();
      const bySlug = new Map<string, any>();
      for (const d of docs as any[]) {
        if (d?.slug) bySlug.set(String(d.slug), d);
      }
      return serialize(
        DEFAULT_PAGES.map((def) => {
          const saved = bySlug.get(def.slug);
          return saved ? normalizePageConfig(saved, def.slug) : def;
        })
      );
    } catch {}
    return serialize(DEFAULT_PAGES);
  },
  ["all-page-configs"],
  { revalidate: CACHE_TTL.short, tags: [CACHE_TAGS.pages] }
);
