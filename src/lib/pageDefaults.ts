export interface PageSectionConfig {
  id: string;
  type: string;
  label: string;
  enabled: boolean;
  order: number;
  title?: string;
  subtitle?: string;
  badge?: string;
  ctaText?: string;
  ctaLink?: string;
  image?: string;
  limit?: number;
  filterTag?: string;
  extra?: Record<string, any>;
}

export interface PageSeoConfig {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  structuredDataType: "TravelAgency" | "WebPage" | "CollectionPage" | "FAQPage" | "Blog" | "ContactPage" | "AboutPage";
}

export interface PageConfigDTO {
  slug: string;
  path: string;
  label: string;
  isPublished: boolean;
  seo: PageSeoConfig;
  sections: PageSectionConfig[];
}

export const DEFAULT_HOME_SECTIONS: PageSectionConfig[] = [
  {
    id: "hero",
    type: "hero",
    label: "Hero & Search Bar",
    enabled: true,
    order: 0,
    title: "Discover the World,",
    subtitle: "Effortlessly!",
    badge: "Tailor-made international holidays crafted around your vibe and budget.",
    ctaText: "Search",
    ctaLink: "/packages",
    image: "/images/figma/raw_18.png",
    limit: 1,
    filterTag: "",
  },
  {
    id: "trending",
    type: "trending",
    label: "Trending Destinations",
    enabled: true,
    order: 1,
    title: "Trending destinations",
    subtitle: "Top hand-picked destinations travelers are loving right now",
    ctaText: "See all",
    ctaLink: "/packages",
    limit: 9,
    filterTag: "",
    extra: {
      autoplay: true,
      intervalSec: 4,
      showArrows: true,
      showDots: true,
      visibleDesktop: 6,
    },
  },
  {
    id: "best-offers",
    type: "best-offers",
    label: "Best Offers Exclusively For You",
    enabled: true,
    order: 2,
    title: "Best Offers Exclusively For You",
    subtitle: "Unbeatable seasonal deals with instant savings",
    badge: "Flat 20% OFF",
    ctaText: "Explore Offers",
    ctaLink: "/packages",
    limit: 4,
    filterTag: "",
  },
  {
    id: "featured-banner",
    type: "featured-banner",
    label: "Full-Width Featured Banner",
    enabled: true,
    order: 3,
    title: "SINGAPORE",
    subtitle: "THE HEART OF UNEXPLORED HIDDEN GEMS",
    badge: "5 Nights • Flights + Visa + Tours",
    ctaText: "Explore Package",
    ctaLink: "/packages?destination=singapore",
    image: "/images/figma/raw_4.jpeg",
    limit: 1,
    filterTag: "singapore",
    extra: { priceBase: 62983 },
  },
  {
    id: "popular-international",
    type: "popular-international",
    label: "Popular International Packages",
    enabled: true,
    order: 4,
    title: "Popular International Packages",
    subtitle: "Filter top-selling holidays across iconic destinations",
    ctaText: "View All Packages",
    ctaLink: "/packages",
    limit: 4,
    filterTag: "All",
  },
  {
    id: "dual-promo",
    type: "dual-promo",
    label: "Dual Promo Cards",
    enabled: true,
    order: 5,
    title: "Handpicked Escapes",
    subtitle: "Custom honeymoon & family itineraries with concierge support",
    ctaText: "Plan Your Trip",
    ctaLink: "/plan-trip",
    limit: 2,
    filterTag: "",
  },
  {
    id: "discover-europe",
    type: "discover-europe",
    label: "Discover Europe Carousel",
    enabled: true,
    order: 6,
    title: "Discover Europe",
    subtitle: "Iconic capitals, alpine peaks & timeless architecture",
    ctaText: "See all",
    ctaLink: "/packages?destination=europe",
    limit: 7,
    filterTag: "europe",
  },
  {
    id: "special-packages",
    type: "special-packages",
    label: "NIMO-Travels Special Packages",
    enabled: true,
    order: 7,
    title: "NIMO-Travels Special Packages",
    subtitle: "Curated bestselling tours with 4★ & 5★ stays",
    ctaText: "See all",
    ctaLink: "/packages",
    limit: 9,
    filterTag: "",
  },
  {
    id: "offer-row-3up",
    type: "offer-row-3up",
    label: "3-Up Offer Banner Row",
    enabled: true,
    order: 8,
    title: "Featured Seasonal Promotions",
    subtitle: "Early-bird, honeymoon, and group saver banners",
    limit: 3,
    filterTag: "",
  },
  {
    id: "holidays-by-theme",
    type: "holidays-by-theme",
    label: "Explore Holidays by Theme",
    enabled: true,
    order: 9,
    title: "Explore Holidays by Theme",
    subtitle: "Pick the travel style that matches your mood",
    image: "/images/figma/raw_9.png",
    limit: 6,
    filterTag: "",
  },
  {
    id: "solo-travelers",
    type: "solo-travelers",
    label: "For Solo Travelers (Dark Band)",
    enabled: true,
    order: 10,
    title: "Discover the World, specially curated for you!",
    subtitle: "Make the best of your solo journey with NIMO-Travels curated packages.",
    badge: "Solo Escapes",
    ctaText: "Explore Solo Trips",
    ctaLink: "/packages?theme=solo",
    image: "/images/figma/raw_12.jpeg",
    limit: 3,
    filterTag: "solo",
  },
  {
    id: "activities-middle-east",
    type: "activities-middle-east",
    label: "Popular Activities & Middle East",
    enabled: true,
    order: 11,
    title: "Discover Middle East",
    subtitle: "Golden deserts, futuristic skylines & cultural wonders",
    ctaText: "See all",
    ctaLink: "/packages?destination=dubai",
    limit: 7,
    filterTag: "middle-east",
  },
  {
    id: "why-choose-us",
    type: "why-choose-us",
    label: "Why Choose NIMO-Travels",
    enabled: true,
    order: 12,
    title: "Why choose NIMO-Travels",
    subtitle: "20k+ happy travelers trust our end-to-end holiday planning",
    limit: 4,
    filterTag: "",
  },
  {
    id: "cta-banner",
    type: "cta-banner",
    label: "Call-to-Action Banner",
    enabled: true,
    order: 13,
    title: "Ready to Plan Your Dream Getaway?",
    subtitle: "Speak with a certified destination specialist and get a tailored quote within hours.",
    ctaText: "Talk to an Expert",
    ctaLink: "/contact",
    limit: 1,
    filterTag: "",
  },
  {
    id: "testimonials",
    type: "testimonials",
    label: "Customer Testimonials",
    enabled: true,
    order: 14,
    title: "What our Travelers are saying",
    subtitle: "Real stories from guests who explored the world with NIMO-Travels",
    ctaText: "View all reviews",
    ctaLink: "/testimonials",
    limit: 6,
    filterTag: "",
  },
  {
    id: "travel-logs",
    type: "travel-logs",
    label: "Travel Log Articles",
    enabled: true,
    order: 15,
    title: "Travel Log",
    subtitle: "Guides, insider tips & inspiring itineraries from our editors",
    ctaText: "See all articles",
    ctaLink: "/blogs",
    limit: 3,
    filterTag: "",
  },
];

export const DEFAULT_PAGES: PageConfigDTO[] = [
  {
    slug: "home",
    path: "/",
    label: "Home Page (/)",
    isPublished: true,
    seo: {
      metaTitle: "NIMO-Travels — Discover the World, Effortlessly!",
      metaDescription:
        "Tailor-made international holiday packages, custom trip planner, and seamless end-to-end travel concierge with 24/7 support.",
      keywords: "holiday packages, international tours, custom trip planner, dubai, thailand, europe, singapore",
      canonicalUrl: "",
      ogTitle: "NIMO-Travels — Discover the World, Effortlessly!",
      ogDescription: "Curated international holidays & custom multi-city trip builder.",
      ogImage: "/images/figma/raw_18.png",
      robotsIndex: true,
      robotsFollow: true,
      structuredDataType: "TravelAgency",
    },
    sections: DEFAULT_HOME_SECTIONS,
  },
  {
    slug: "packages",
    path: "/packages",
    label: "Tour Packages",
    isPublished: true,
    seo: {
      metaTitle: "Tour Packages — NIMO-Travels",
      metaDescription:
        "Browse curated international tour packages across Dubai, Thailand, Paris, Singapore, Turkey & Norway with transparent pricing.",
      keywords: "tour packages, vacation deals, group tours, honeymoon packages",
      canonicalUrl: "",
      ogTitle: "Curated Tour Packages | NIMO-Travels",
      ogDescription: "Filter packages by destination, budget, star rating, and duration.",
      ogImage: "/images/figma/raw_5.jpeg",
      robotsIndex: true,
      robotsFollow: true,
      structuredDataType: "CollectionPage",
    },
    sections: [
      {
        id: "packages-header",
        type: "page-header",
        label: "Listing Header",
        enabled: true,
        order: 0,
        title: "Explore All Tour Packages",
        subtitle: "Handpicked holidays with flexible dates, stays, and guided tours.",
        limit: 9,
      },
    ],
  },
  {
    slug: "plan-trip",
    path: "/plan-trip",
    label: "Plan Your Trip",
    isPublished: true,
    seo: {
      metaTitle: "Custom Trip Planner — NIMO-Travels",
      metaDescription:
        "Build your custom multi-city holiday itinerary with hotels, activities, transfers, live route map, and instant dynamic pricing.",
      keywords: "trip planner, custom itinerary, multi-city travel builder",
      canonicalUrl: "",
      ogTitle: "Build Your Custom Holiday | NIMO-Travels",
      ogDescription: "Design day-by-day trips with live map & real-time quote engine.",
      ogImage: "/images/figma/raw_4.jpeg",
      robotsIndex: true,
      robotsFollow: true,
      structuredDataType: "WebPage",
    },
    sections: [
      {
        id: "planner-hero",
        type: "page-header",
        label: "Trip Builder Intro",
        enabled: true,
        order: 0,
        title: "Plan Your Trip",
        subtitle: "Customize cities, hotels, activities, and transfers with live pricing.",
        limit: 1,
      },
    ],
  },
  {
    slug: "about",
    path: "/about",
    label: "About Us",
    isPublished: true,
    seo: {
      metaTitle: "About NIMO-Travels — Our Story & Mission",
      metaDescription:
        "Learn how NIMO-Travels crafts seamless international holidays for 20,000+ happy travelers with certified destination experts.",
      keywords: "about nimo travels, travel agency story, concierge travel",
      canonicalUrl: "",
      ogTitle: "About NIMO-Travels",
      ogDescription: "Seamless, tailor-made travel planning since day one.",
      ogImage: "/images/figma/raw_11.png",
      robotsIndex: true,
      robotsFollow: true,
      structuredDataType: "AboutPage",
    },
    sections: [
      {
        id: "about-hero",
        type: "page-header",
        label: "About Hero",
        enabled: true,
        order: 0,
        title: "About NIMO-Travels",
        subtitle: "Passionate travel specialists curating unforgettable journeys worldwide.",
        image: "/images/figma/raw_11.png",
      },
    ],
  },
  {
    slug: "contact",
    path: "/contact",
    label: "Contact Us",
    isPublished: true,
    seo: {
      metaTitle: "Contact Us — NIMO-Travels",
      metaDescription:
        "Reach our travel concierge team for custom holiday quotes, group bookings, visa assistance, and 24/7 trip support.",
      keywords: "contact nimo travels, travel enquiry, customer support",
      canonicalUrl: "",
      ogTitle: "Talk to a Travel Expert | NIMO-Travels",
      ogDescription: "Get a personalized quote within hours.",
      ogImage: "/images/figma/raw_2.jpeg",
      robotsIndex: true,
      robotsFollow: true,
      structuredDataType: "ContactPage",
    },
    sections: [
      {
        id: "contact-hero",
        type: "page-header",
        label: "Contact Hero",
        enabled: true,
        order: 0,
        title: "Contact Us",
        subtitle: "We are here 24/7 to help plan your next escape.",
      },
    ],
  },
  {
    slug: "testimonials",
    path: "/testimonials",
    label: "Testimonials",
    isPublished: true,
    seo: {
      metaTitle: "Traveler Reviews & Testimonials — NIMO-Travels",
      metaDescription:
        "Read verified reviews from couples, families, and solo travelers who booked international holidays with NIMO-Travels.",
      keywords: "nimo travels reviews, customer testimonials, travel ratings",
      canonicalUrl: "",
      ogTitle: "Verified Traveler Reviews | NIMO-Travels",
      ogDescription: "Rated 4.7/5 by 2,300+ happy travelers.",
      ogImage: "/images/figma/raw_20.png",
      robotsIndex: true,
      robotsFollow: true,
      structuredDataType: "WebPage",
    },
    sections: [
      {
        id: "testimonials-hero",
        type: "page-header",
        label: "Testimonials Intro",
        enabled: true,
        order: 0,
        title: "What Our Travelers Say",
        subtitle: "Authentic stories and 5-star memories from around the globe.",
      },
    ],
  },
  {
    slug: "blogs",
    path: "/blogs",
    label: "Travelogs / Blog",
    isPublished: true,
    seo: {
      metaTitle: "Travelog & Holiday Guides — NIMO-Travels",
      metaDescription:
        "Expert destination guides, packing tips, visa checklists, and insider itineraries written by the NIMO-Travels editorial team.",
      keywords: "travel blog, destination guides, holiday tips, itineraries",
      canonicalUrl: "",
      ogTitle: "Travel Log & Guides | NIMO-Travels",
      ogDescription: "Stories, tips & inspiration for your next trip.",
      ogImage: "/images/figma/raw_11.png",
      robotsIndex: true,
      robotsFollow: true,
      structuredDataType: "Blog",
    },
    sections: [
      {
        id: "blogs-hero",
        type: "page-header",
        label: "Blog Header",
        enabled: true,
        order: 0,
        title: "Travel Log & Guides",
        subtitle: "Insider inspiration for every corner of the world.",
        limit: 9,
      },
    ],
  },
  {
    slug: "faqs",
    path: "/faqs",
    label: "FAQs",
    isPublished: true,
    seo: {
      metaTitle: "Frequently Asked Questions — NIMO-Travels",
      metaDescription:
        "Find answers about bookings, payments, cancellations, visas, custom itineraries, and 24/7 on-trip concierge support.",
      keywords: "travel faq, booking questions, visa faq, cancellation policy",
      canonicalUrl: "",
      ogTitle: "Help & FAQs | NIMO-Travels",
      ogDescription: "Quick answers to common holiday planning questions.",
      ogImage: "/images/figma/raw_15.jpeg",
      robotsIndex: true,
      robotsFollow: true,
      structuredDataType: "FAQPage",
    },
    sections: [
      {
        id: "faqs-hero",
        type: "page-header",
        label: "FAQs Header",
        enabled: true,
        order: 0,
        title: "Frequently Asked Questions",
        subtitle: "Everything you need to know before you pack your bags.",
      },
    ],
  },
];

export function getDefaultPageConfig(slug: string): PageConfigDTO {
  const found = DEFAULT_PAGES.find((p) => p.slug === slug);
  if (found) return JSON.parse(JSON.stringify(found));
  return JSON.parse(JSON.stringify(DEFAULT_PAGES[0]));
}

export function normalizePageConfig(raw: any, fallbackSlug = "home"): PageConfigDTO {
  const base = getDefaultPageConfig(raw?.slug || fallbackSlug);
  const rawSections: any[] = Array.isArray(raw?.sections) ? raw.sections : [];

  // Merge saved sections with defaults so newly added default sections never disappear
  let sections: PageSectionConfig[];
  if (rawSections.length === 0) {
    sections = base.sections;
  } else {
    const byId = new Map<string, PageSectionConfig>();
    for (const def of base.sections) {
      byId.set(def.id, { ...def });
    }
    const ordered: PageSectionConfig[] = [];
    for (const s of rawSections) {
      const id = String(s?.id ?? "").trim();
      if (!id) continue;
      const def = byId.get(id);
      if (def) byId.delete(id);
      ordered.push({
        id,
        type: String(s?.type ?? def?.type ?? id),
        label: String(s?.label ?? def?.label ?? id),
        enabled: s?.enabled !== false,
        order: Number.isFinite(Number(s?.order)) ? Number(s.order) : ordered.length,
        title: s?.title !== undefined ? String(s.title) : def?.title ?? "",
        subtitle: s?.subtitle !== undefined ? String(s.subtitle) : def?.subtitle ?? "",
        badge: s?.badge !== undefined ? String(s.badge) : def?.badge ?? "",
        ctaText: s?.ctaText !== undefined ? String(s.ctaText) : def?.ctaText ?? "",
        ctaLink: s?.ctaLink !== undefined ? String(s.ctaLink) : def?.ctaLink ?? "",
        image: s?.image !== undefined ? String(s.image) : def?.image ?? "",
        limit: s?.limit !== undefined ? Math.max(1, Math.round(Number(s.limit) || def?.limit || 4)) : def?.limit ?? 4,
        filterTag: s?.filterTag !== undefined ? String(s.filterTag) : def?.filterTag ?? "",
        extra: { ...(def?.extra ?? {}), ...(typeof s?.extra === "object" && s?.extra ? s.extra : {}) },
      });
    }
    // Append any new defaults that weren't saved yet
    for (const remaining of byId.values()) {
      ordered.push({ ...remaining, order: ordered.length });
    }
    sections = ordered
      .sort((a, b) => a.order - b.order)
      .map((s, idx) => ({ ...s, order: idx }));
  }

  return {
    slug: base.slug,
    path: base.path,
    label: String(raw?.label || base.label),
    isPublished: raw?.isPublished !== false,
    seo: {
      metaTitle: String(raw?.seo?.metaTitle ?? base.seo.metaTitle),
      metaDescription: String(raw?.seo?.metaDescription ?? base.seo.metaDescription),
      keywords: String(raw?.seo?.keywords ?? base.seo.keywords),
      canonicalUrl: String(raw?.seo?.canonicalUrl ?? base.seo.canonicalUrl),
      ogTitle: String(raw?.seo?.ogTitle ?? base.seo.ogTitle),
      ogDescription: String(raw?.seo?.ogDescription ?? base.seo.ogDescription),
      ogImage: String(raw?.seo?.ogImage ?? base.seo.ogImage),
      robotsIndex: raw?.seo?.robotsIndex !== false,
      robotsFollow: raw?.seo?.robotsFollow !== false,
      structuredDataType: raw?.seo?.structuredDataType || base.seo.structuredDataType,
    },
    sections,
  };
}
