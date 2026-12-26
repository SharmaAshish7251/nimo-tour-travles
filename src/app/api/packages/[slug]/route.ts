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
