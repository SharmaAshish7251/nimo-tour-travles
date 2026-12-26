import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Package } from "@/models";
import { getPackagesList } from "@/lib/queries";
import { getSession } from "@/lib/auth";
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
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  try {
    await connectDB();
    const body = await req.json();
    const slug = body.slug || slugify(body.title);
    const created = await Package.create({
      ...body,
      slug,
      destinationSlug: body.destinationSlug || slugify(body.destinationName || "dubai"),
      days: Number(body.nights || 4) + 1,
    });
    revalidateCacheTags([CACHE_TAGS.packages, CACHE_TAGS.home]);
    return NextResponse.json({ package: created }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create package" }, { status: 500 });
  }
}
