import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Package } from "@/models";
import { getPackagesList } from "@/lib/queries";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { PACKAGE_ALLOWED_FIELDS, pickAllowedFields } from "@/lib/validators";
import { slugify } from "@/lib/utils";
import { CACHE_TAGS, PUBLIC_CACHE_HEADER, revalidateCacheTags } from "@/lib/cache";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const packages = await getPackagesList({
    destination: searchParams.get("destination") || undefined,
    theme: searchParams.get("theme") || undefined,
    q: searchParams.get("q") || undefined,
    sort: searchParams.get("sort") || undefined,
    stars: searchParams.get("stars") ? Number(searchParams.get("stars")) : undefined,
    maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
    minNights: searchParams.get("minNights") ? Number(searchParams.get("minNights")) : undefined,
    maxNights: searchParams.get("maxNights") ? Number(searchParams.get("maxNights")) : undefined,
    packageType: searchParams.get("packageType") || undefined,
    premium: searchParams.get("premium") === "true",
  });
  return NextResponse.json(
    { packages, total: packages.length },
    { headers: { "Cache-Control": PUBLIC_CACHE_HEADER } }
  );
}

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const rawBody = (await req.json().catch(() => null)) ?? {};
    const safe = pickAllowedFields<Record<string, any>>(rawBody, PACKAGE_ALLOWED_FIELDS);
    const title = String(safe.title ?? "").trim();
    if (!title) {
      return NextResponse.json({ error: "Package title is required." }, { status: 400 });
    }
    const nights = Math.max(1, Number(safe.nights) || 4);
    const slug = slugify(String(safe.slug || title));
    const created = await Package.create({
      ...safe,
      title,
      slug,
      destinationSlug: safe.destinationSlug || slugify(String(safe.destinationName || "dubai")),
      nights,
      days: Number(safe.days) || nights + 1,
      basePricePerPerson: Math.max(0, Number(safe.basePricePerPerson) || 0),
      originalPricePerPerson: Math.max(0, Number(safe.originalPricePerPerson) || Number(safe.basePricePerPerson) || 0),
    });
    revalidateCacheTags([CACHE_TAGS.packages, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "create", "package", `${created.title} (${created.slug})`);
    return NextResponse.json({ package: created }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create package" }, { status: 500 });
  }
}
