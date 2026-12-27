import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { isValidObjectId } from "@/lib/validators";
import { Destination } from "@/models";
import { slugify } from "@/lib/utils";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const name = String(body?.name ?? "").trim();
    if (!name) return NextResponse.json({ error: "Destination name is required" }, { status: 400 });

    await connectDB();
    const slug = body?.slug ? slugify(body.slug) : slugify(name);
    const created = await Destination.create({
      name,
      slug,
      country: String(body?.country ?? name).trim(),
      region: body?.region || "asia",
      heroImage: body?.heroImage || body?.thumbnail || "/images/figma/extra_6.jpeg",
      thumbnail: body?.thumbnail || body?.heroImage || "/images/figma/extra_6.jpeg",
      description: String(body?.description ?? ""),
      tourCount: Math.max(0, Number(body?.tourCount) || 0),
      isTrending: Boolean(body?.isTrending),
      isFeatured: Boolean(body?.isFeatured),
      displayOrder: Number(body?.displayOrder) || 10,
    });
    revalidateCacheTags([CACHE_TAGS.home, CACHE_TAGS.planner]);
    await logAdminAction(auth.session, "create", "destination", created.name);
    return NextResponse.json({ destination: created }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create destination" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const id = String(body?.id ?? body?._id ?? "").trim();
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid destination id" }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (body?.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) return NextResponse.json({ error: "Destination name cannot be empty" }, { status: 400 });
      updates.name = name;
    }
    if (body?.slug !== undefined && String(body.slug).trim()) {
      updates.slug = slugify(String(body.slug));
    }
    if (body?.country !== undefined) updates.country = String(body.country).trim();
    if (body?.region !== undefined) updates.region = String(body.region);
    if (body?.description !== undefined) updates.description = String(body.description);
    if (body?.heroImage !== undefined) updates.heroImage = String(body.heroImage || "/images/figma/extra_6.jpeg");
    if (body?.thumbnail !== undefined) updates.thumbnail = String(body.thumbnail || "/images/figma/extra_6.jpeg");
    if (body?.tourCount !== undefined) updates.tourCount = Math.max(0, Math.round(Number(body.tourCount) || 0));
    if (body?.displayOrder !== undefined) updates.displayOrder = Math.round(Number(body.displayOrder) || 0);
    if (body?.isTrending !== undefined) updates.isTrending = Boolean(body.isTrending);
    if (body?.isFeatured !== undefined) updates.isFeatured = Boolean(body.isFeatured);

    await connectDB();
    const updated = await Destination.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    if (!updated) return NextResponse.json({ error: "Destination not found" }, { status: 404 });

    revalidateCacheTags([CACHE_TAGS.home, CACHE_TAGS.planner]);
    await logAdminAction(auth.session, "update", "destination", (updated as any)?.name || id);
    return NextResponse.json({ destination: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to update destination" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid destination id" }, { status: 400 });
    await connectDB();
    const deleted = await Destination.findByIdAndDelete(id).lean();
    revalidateCacheTags([CACHE_TAGS.home, CACHE_TAGS.planner]);
    await logAdminAction(auth.session, "delete", "destination", (deleted as any)?.name || id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
