import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Review } from "@/models";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = (await req.json().catch(() => null)) ?? {};
    const authorName = String(body?.authorName ?? "").trim();
    const title = String(body?.title ?? "").trim() || "Great experience";
    const comment = String(body?.comment ?? "").trim();
    const rating = Math.min(5, Math.max(1, Number(body?.rating) || 5));

    if (!authorName || !comment) {
      return NextResponse.json(
        { error: "Name and review comment are required." },
        { status: 400 }
      );
    }

    const fallbackReview = {
      _id: `rev-${Date.now()}`,
      packageSlug: slug,
      authorName,
      rating,
      title,
      comment,
      status: "approved",
      createdAt: new Date().toISOString().slice(0, 10),
    };

    try {
      await connectDB();
      const created = await Review.create({
        packageSlug: slug,
        authorName,
        rating,
        title,
        comment,
        status: "approved",
      });
      revalidateCacheTags([CACHE_TAGS.reviews, CACHE_TAGS.packages]);
      return NextResponse.json({ review: created }, { status: 201 });
    } catch {
      return NextResponse.json(
        { review: fallbackReview, offlinePreview: true },
        { status: 201 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid review payload." },
      { status: 400 }
    );
  }
}
