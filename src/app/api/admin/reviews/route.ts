import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { Package, Review, Testimonial } from "@/models";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";
import { logAdminAction } from "@/lib/audit";
import { isValidObjectId } from "@/lib/validators";

async function recalculatePackageRating(packageSlug: string): Promise<{ avg: number; count: number }> {
  const slug = String(packageSlug ?? "").trim();
  if (!slug) return { avg: 0, count: 0 };
  try {
    const agg = await Review.aggregate([
      { $match: { packageSlug: slug, status: "approved" } },
      {
        $group: {
          _id: null,
          avg: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]);
    const count = Number(agg?.[0]?.count) || 0;
    const avg = count > 0 ? Math.round((Number(agg?.[0]?.avg) || 0) * 10) / 10 : 0;
    await Package.findOneAndUpdate(
      { slug },
      { $set: { ratingAvg: avg, reviewCount: count } }
    );
    revalidatePath(`/packages/${slug}`);
    revalidatePath("/packages");
    revalidatePath("/");
    return { avg, count };
  } catch (err) {
    console.error("Failed to recalculate package rating:", err);
    return { avg: 0, count: 0 };
  }
}

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const [reviews, testimonials] = await Promise.all([
      Review.find().sort({ createdAt: -1 }).lean(),
      Testimonial.find().sort({ displayOrder: 1, createdAt: -1 }).lean(),
    ]);
    return NextResponse.json({
      reviews: Array.isArray(reviews) ? reviews : [],
      testimonials: Array.isArray(testimonials) ? testimonials : [],
    });
  } catch {
    return NextResponse.json({ reviews: [], testimonials: [] });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const kind = String(body?.kind ?? "testimonial");
    await connectDB();

    if (kind === "testimonial") {
      const authorName = String(body?.authorName ?? "").trim();
      const quote = String(body?.quote ?? "").trim();
      if (!authorName || !quote) {
        return NextResponse.json({ error: "Author name and quote are required" }, { status: 400 });
      }
      const created = await Testimonial.create({
        authorName,
        authorRole: String(body?.authorRole ?? "Traveler").trim() || "Traveler",
        avatar: String(body?.avatar ?? "").trim() || "/images/figma/raw_1.jpeg",
        rating: Math.min(5, Math.max(1, Math.round(Number(body?.rating) || 5))),
        quote,
        isFeatured: body?.isFeatured !== false,
        displayOrder: Math.round(Number(body?.displayOrder) || 10),
      });
      revalidateCacheTags([CACHE_TAGS.testimonials, CACHE_TAGS.home]);
      await logAdminAction(auth.session, "Created", "Testimonial", authorName);
      return NextResponse.json({ item: created }, { status: 201 });
    }

    return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Failed to create testimonial" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const kind = String(body?.kind ?? "review");
    const id = String(body?.id ?? body?._id ?? "").trim();
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    await connectDB();
    if (kind === "review") {
      const status = String(body?.status ?? "approved");
      if (!["pending", "approved", "rejected"].includes(status)) {
        return NextResponse.json({ error: "Invalid review status" }, { status: 400 });
      }
      const updated = await Review.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean();
      if (!updated) return NextResponse.json({ error: "Review not found" }, { status: 404 });
      const pkgSlug = String((updated as any)?.packageSlug || "");
      const packageRating = pkgSlug ? await recalculatePackageRating(pkgSlug) : { avg: 0, count: 0 };
      revalidateCacheTags([CACHE_TAGS.reviews, CACHE_TAGS.packages, CACHE_TAGS.home]);
      await logAdminAction(auth.session, `Marked ${status}`, "Review", pkgSlug || id);
      return NextResponse.json({ item: updated, packageRating });
    }

    const updates: Record<string, unknown> = {};
    if (body?.authorName !== undefined) updates.authorName = String(body.authorName).trim();
    if (body?.authorRole !== undefined) updates.authorRole = String(body.authorRole).trim();
    if (body?.avatar !== undefined) updates.avatar = String(body.avatar).trim();
    if (body?.rating !== undefined) updates.rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));
    if (body?.quote !== undefined) updates.quote = String(body.quote).trim();
    if (body?.isFeatured !== undefined) updates.isFeatured = Boolean(body.isFeatured);
    if (body?.displayOrder !== undefined) updates.displayOrder = Math.round(Number(body.displayOrder) || 0);

    const updated = await Testimonial.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    if (!updated) return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
    revalidateCacheTags([CACHE_TAGS.testimonials, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "Updated", "Testimonial", (updated as any)?.authorName || id);
    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const kind = String(searchParams.get("kind") ?? "review");
    const id = searchParams.get("id");
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    await connectDB();
    if (kind === "review") {
      const deleted = await Review.findByIdAndDelete(id).lean();
      const pkgSlug = String((deleted as any)?.packageSlug || "");
      const packageRating = pkgSlug ? await recalculatePackageRating(pkgSlug) : { avg: 0, count: 0 };
      revalidateCacheTags([CACHE_TAGS.reviews, CACHE_TAGS.packages, CACHE_TAGS.home]);
      await logAdminAction(auth.session, "Deleted", "Review", pkgSlug || id);
      return NextResponse.json({ ok: true, packageRating });
    } else {
      await Testimonial.findByIdAndDelete(id);
      revalidateCacheTags([CACHE_TAGS.testimonials, CACHE_TAGS.home]);
      await logAdminAction(auth.session, "Deleted", "Testimonial", id);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
