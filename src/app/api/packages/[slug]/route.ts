import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Package } from "@/models";
import { getSession } from "@/lib/auth";
import { getPackageBySlug } from "@/lib/queries";
import { CACHE_TAGS, PUBLIC_CACHE_HEADER, revalidateCacheTags } from "@/lib/cache";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const data = await getPackageBySlug(slug);
  return NextResponse.json(data, {
    headers: { "Cache-Control": PUBLIC_CACHE_HEADER },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getSession();
  if (!session || (session.role !== "admin" && session.role !== "agent")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  try {
    const { slug } = await context.params;
    const body = (await req.json().catch(() => null)) ?? {};
    await connectDB();

    const nights = Math.max(1, Number(body?.nights) || 4);
    const update: Record<string, unknown> = {
      ...body,
      nights,
      days: Number(body?.days) || nights + 1,
    };
    delete update._id;
    delete update.__v;
    delete update.createdAt;
    delete update.updatedAt;

    const filter = slug.match(/^[0-9a-fA-F]{24}$/)
      ? { $or: [{ _id: slug }, { slug }] }
      : { slug };

    const updated = await Package.findOneAndUpdate(filter, { $set: update }, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }
    revalidateCacheTags([CACHE_TAGS.packages, CACHE_TAGS.home]);
    return NextResponse.json({ package: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to update package" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  try {
    const { slug } = await context.params;
    await connectDB();
    await Package.findOneAndDelete({ $or: [{ slug }, { _id: slug.match(/^[0-9a-fA-F]{24}$/) ? slug : undefined }] });
    revalidateCacheTags([CACHE_TAGS.packages, CACHE_TAGS.home]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
