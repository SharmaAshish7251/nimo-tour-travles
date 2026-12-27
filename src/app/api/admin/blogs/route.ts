import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { isValidObjectId } from "@/lib/validators";
import { Blog } from "@/models";
import { slugify } from "@/lib/utils";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const title = String(body?.title ?? "").trim();
    if (!title) return NextResponse.json({ error: "Blog title is required" }, { status: 400 });

    await connectDB();
    const created = await Blog.create({
      title,
      slug: body?.slug ? slugify(body.slug) : slugify(title),
      excerpt: String(body?.excerpt ?? ""),
      content: String(body?.content ?? ""),
      coverImage: body?.coverImage || "/images/figma/raw_11.png",
      category: String(body?.category || "Travel Tips"),
      authorName: String(body?.authorName || auth.session.name),
      readingTimeMin: Math.max(1, Number(body?.readingTimeMin) || 5),
      publishedAt: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      status: body?.status === "draft" ? "draft" : "published",
    });
    revalidateCacheTags([CACHE_TAGS.blogs, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "create", "blog", created.title);
    return NextResponse.json({ blog: created }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create blog" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const id = String(body?.id ?? body?._id ?? "").trim();
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid blog id" }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (body?.title !== undefined) {
      const title = String(body.title).trim();
      if (!title) return NextResponse.json({ error: "Title cannot be empty" }, { status: 400 });
      updates.title = title;
    }
    if (body?.slug !== undefined && String(body.slug).trim()) {
      updates.slug = slugify(String(body.slug));
    }
    if (body?.category !== undefined) updates.category = String(body.category).trim() || "Travel Tips";
    if (body?.excerpt !== undefined) updates.excerpt = String(body.excerpt);
    if (body?.content !== undefined) updates.content = String(body.content);
    if (body?.coverImage !== undefined) updates.coverImage = String(body.coverImage || "/images/figma/raw_11.png");
    if (body?.authorName !== undefined) updates.authorName = String(body.authorName).trim() || auth.session.name;
    if (body?.readingTimeMin !== undefined) updates.readingTimeMin = Math.max(1, Math.round(Number(body.readingTimeMin) || 5));
    if (body?.status === "draft" || body?.status === "published") updates.status = body.status;

    await connectDB();
    const updated = await Blog.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    if (!updated) return NextResponse.json({ error: "Blog not found" }, { status: 404 });

    revalidateCacheTags([CACHE_TAGS.blogs, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "update", "blog", (updated as any)?.title || id);
    return NextResponse.json({ blog: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to update blog" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid blog id" }, { status: 400 });
    await connectDB();
    const deleted = await Blog.findByIdAndDelete(id).lean();
    revalidateCacheTags([CACHE_TAGS.blogs, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "delete", "blog", (deleted as any)?.title || id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
