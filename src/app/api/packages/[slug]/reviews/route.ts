import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Package, Review } from "@/models";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp } from "@/lib/validators";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await connectDB();
    const reviews = await Review.find({
      packageSlug: String(slug),
      status: "approved",
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return NextResponse.json({
      reviews: Array.isArray(reviews) ? reviews : [],
    });
  } catch (err) {
    console.error("Review fetch error:", err);
    return NextResponse.json({ error: "Failed to load reviews." }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ip = getClientIp(req);
    const rl = checkRateLimit(`review:${ip}:${slug}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many reviews submitted. Please retry in ${rl.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    const body = (await req.json().catch(() => null)) ?? {};
    const authorName = String(body?.authorName ?? "").trim().slice(0, 80);
    const title = (String(body?.title ?? "").trim() || "Great experience").slice(0, 120);
    const comment = String(body?.comment ?? "").trim().slice(0, 1500);
    const rating = Math.min(5, Math.max(1, Math.round(Number(body?.rating) || 5)));

    if (!authorName || !comment) {
      return NextResponse.json(
        { error: "Name and review comment are required." },
        { status: 400 }
      );
    }

    try {
      await connectDB();
      const pkgExists = await Package.exists({ slug: String(slug) });
      if (!pkgExists) {
        return NextResponse.json({ error: "Package not found." }, { status: 404 });
      }
      const created = await Review.create({
        packageSlug: String(slug),
        authorName,
        rating,
        title,
        comment,
        status: "pending",
      });
      revalidateCacheTags([CACHE_TAGS.reviews]);
      return NextResponse.json(
        {
          review: created,
          message: "Thank you! Your review has been submitted for approval.",
        },
        { status: 201 }
      );
    } catch (err) {
      console.error("Review submission error:", err);
      return NextResponse.json(
        { error: "Unable to submit review right now. Please try again shortly." },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid review payload." },
      { status: 400 }
    );
  }
}
