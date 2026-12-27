import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Package } from "@/models";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import {
  isValidObjectId,
  PACKAGE_ALLOWED_FIELDS,
  PACKAGE_STATUSES,
  pickAllowedFields,
} from "@/lib/validators";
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
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const { slug } = await context.params;
    const rawBody = (await req.json().catch(() => null)) ?? {};
    const update = pickAllowedFields<Record<string, any>>(rawBody, PACKAGE_ALLOWED_FIELDS);

    if (update.status !== undefined && !PACKAGE_STATUSES.has(String(update.status))) {
      return NextResponse.json({ error: "Invalid package status." }, { status: 400 });
    }
    if (update.nights !== undefined) {
      const nights = Math.max(1, Number(update.nights) || 4);
      update.nights = nights;
      if (update.days === undefined) update.days = nights + 1;
    }
    if (update.basePricePerPerson !== undefined) {
      update.basePricePerPerson = Math.max(0, Number(update.basePricePerPerson) || 0);
    }
    if (update.originalPricePerPerson !== undefined) {
      update.originalPricePerPerson = Math.max(0, Number(update.originalPricePerPerson) || 0);
    }

    await connectDB();
    const filter = isValidObjectId(slug) ? { $or: [{ _id: slug }, { slug }] } : { slug };

    const updated = await Package.findOneAndUpdate(filter, { $set: update }, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }
    revalidateCacheTags([CACHE_TAGS.packages, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "update", "package", `${updated.title} (${updated.slug})`);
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
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { slug } = await context.params;
    await connectDB();
    const filter = isValidObjectId(slug) ? { $or: [{ _id: slug }, { slug }] } : { slug };
    const deleted = await Package.findOneAndDelete(filter).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }
    revalidateCacheTags([CACHE_TAGS.packages, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "delete", "package", `${deleted.title} (${deleted.slug})`);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
