import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { Package, Blog, Destination, Theme } from "@/models";

export interface RouteSuggestion {
  label: string;
  href: string;
  group: "Page" | "Package" | "Destination" | "Theme" | "Blog";
}

const STATIC_PAGES: RouteSuggestion[] = [
  { label: "Home Page", href: "/", group: "Page" },
  { label: "All Tour Packages", href: "/packages", group: "Page" },
  { label: "Plan Your Trip (Builder)", href: "/plan-trip", group: "Page" },
  { label: "About Us", href: "/about", group: "Page" },
  { label: "Contact Us", href: "/contact", group: "Page" },
  { label: "Testimonials / Reviews", href: "/testimonials", group: "Page" },
  { label: "Travelogs / Blogs", href: "/blogs", group: "Page" },
  { label: "FAQs", href: "/faqs", group: "Page" },
  { label: "My Bookings", href: "/account/bookings", group: "Page" },
  { label: "My Enquiries", href: "/account/enquiries", group: "Page" },
  { label: "My Profile", href: "/account/profile", group: "Page" },
  { label: "Admin Console", href: "/admin", group: "Page" },
  { label: "Site Map (XML)", href: "/sitemap.xml", group: "Page" },
  { label: "Customizable Packages", href: "/packages?packageType=customizable", group: "Page" },
  { label: "Group Departures", href: "/packages?packageType=group", group: "Page" },
  { label: "Luxury & Premium", href: "/packages?premium=true", group: "Page" },
];

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  const suggestions: RouteSuggestion[] = [...STATIC_PAGES];

  try {
    await connectDB();
    const [packages, blogs, destinations, themes] = await Promise.all([
      Package.find({ status: "published" }).select("title slug").lean(),
      Blog.find({ status: "published" }).select("title slug").lean(),
      Destination.find().select("name slug").lean(),
      Theme.find().select("name slug").lean(),
    ]);

    for (const d of destinations as any[]) {
      if (d?.slug && d?.name) {
        suggestions.push({
          label: `${d.name} Packages`,
          href: `/packages?destination=${d.slug}`,
          group: "Destination",
        });
      }
    }
    for (const t of themes as any[]) {
      if (t?.slug && t?.name) {
        suggestions.push({
          label: `${t.name}`,
          href: `/packages?theme=${t.slug}`,
          group: "Theme",
        });
      }
    }
    for (const p of packages as any[]) {
      if (p?.slug && p?.title) {
        suggestions.push({
          label: p.title,
          href: `/packages/${p.slug}`,
          group: "Package",
        });
      }
    }
    for (const b of blogs as any[]) {
      if (b?.slug && b?.title) {
        suggestions.push({
          label: b.title,
          href: `/blogs/${b.slug}`,
          group: "Blog",
        });
      }
    }
  } catch {
    // Gracefully return static pages if DB is unavailable
  }

  return NextResponse.json({ routes: suggestions });
}
