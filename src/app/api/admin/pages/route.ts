import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { PageConfig } from "@/models";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";
import { logAdminAction } from "@/lib/audit";
import {
  DEFAULT_PAGES,
  getDefaultPageConfig,
  normalizePageConfig,
} from "@/lib/pageDefaults";

export async function GET(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const slug = String(searchParams.get("slug") ?? "").toLowerCase().trim();

    if (slug) {
      const doc = await PageConfig.findOne({ slug }).lean();
      return NextResponse.json({
        page: doc ? normalizePageConfig(doc, slug) : getDefaultPageConfig(slug),
      });
    }

    const docs = await PageConfig.find().lean();
    const bySlug = new Map<string, any>();
    for (const d of docs as any[]) {
      if (d?.slug) bySlug.set(String(d.slug), d);
    }
    const pages = DEFAULT_PAGES.map((def) => {
      const saved = bySlug.get(def.slug);
      return saved ? normalizePageConfig(saved, def.slug) : def;
    });
    return NextResponse.json({ pages });
  } catch (err) {
    console.error("Failed to fetch page configs:", err);
    return NextResponse.json(
      { error: "Database unavailable — showing defaults", pages: DEFAULT_PAGES },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const slug = String(body?.slug ?? "").toLowerCase().trim();
    if (!slug || !DEFAULT_PAGES.some((p) => p.slug === slug)) {
      return NextResponse.json({ error: "Invalid page slug" }, { status: 400 });
    }

    const normalized = normalizePageConfig(body, slug);

    await connectDB();
    const updated = await PageConfig.findOneAndUpdate(
      { slug },
      { $set: normalized },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    revalidateCacheTags([CACHE_TAGS.pages, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "Updated page & SEO", "Page", normalized.label);
    try {
      revalidatePath(normalized.path);
      revalidatePath("/sitemap.xml");
    } catch {
      // safe no-op
    }

    return NextResponse.json({
      page: normalizePageConfig(updated, slug),
      savedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Failed to save page config:", err);
    return NextResponse.json({ error: "Failed to save page configuration" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  // Reset a page back to default Figma configuration
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const slug = String(body?.slug ?? "").toLowerCase().trim();
    if (!slug || !DEFAULT_PAGES.some((p) => p.slug === slug)) {
      return NextResponse.json({ error: "Invalid page slug" }, { status: 400 });
    }
    const def = getDefaultPageConfig(slug);

    await connectDB();
    await PageConfig.findOneAndUpdate(
      { slug },
      { $set: def },
      { upsert: true, new: true }
    );

    revalidateCacheTags([CACHE_TAGS.pages, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "Reset to default", "Page", def.label);
    try {
      revalidatePath(def.path);
      revalidatePath("/sitemap.xml");
    } catch {}

    return NextResponse.json({ page: def, reset: true });
  } catch (err) {
    console.error("Failed to reset page config:", err);
    return NextResponse.json({ error: "Failed to reset page configuration" }, { status: 500 });
  }
}
