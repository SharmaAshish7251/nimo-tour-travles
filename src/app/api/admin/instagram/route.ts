import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";
import { getInstagramAppConfig } from "@/lib/integrations";
import { isValidObjectId } from "@/lib/validators";
import { InstagramPost, Setting } from "@/models";

const VALID_MEDIA = new Set(["IMAGE", "VIDEO", "CAROUSEL_ALBUM"]);

function sanitizePermalink(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (!s) return "https://instagram.com";
  if (s.startsWith("https://") || s.startsWith("http://")) return s;
  return `https://instagram.com/${s.replace(/^@/, "")}`;
}

export async function GET(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const origin = configuredOrigin || new URL(req.url).origin;
  const callbackUrl = `${origin}/api/admin/instagram/oauth/callback`;
  const igCfg = await getInstagramAppConfig();
  const appConfigured = Boolean(igCfg.appId && igCfg.appSecret);

  try {
    await connectDB();
    const [posts, setting] = await Promise.all([
      InstagramPost.find().sort({ displayOrder: 1, createdAt: -1 }).lean(),
      Setting.findOne({ key: "global" })
        .select("instagramHandle +instagramAccessToken instagramTokenExpiresAt instagramConnectedAt instagramUserId")
        .lean(),
    ]);
    const hasDbToken = Boolean((setting as any)?.instagramAccessToken);
    const hasEnvToken = Boolean(process.env.INSTAGRAM_ACCESS_TOKEN?.trim());
    return NextResponse.json({
      posts: Array.isArray(posts) ? posts : [],
      handle: String(setting?.instagramHandle || "@ashish_sharma_lara"),
      tokenConfigured: hasDbToken || hasEnvToken,
      oauthConnected: hasDbToken,
      appConfigured,
      callbackUrl,
      connectedAt: (setting as any)?.instagramConnectedAt || null,
      expiresAt: (setting as any)?.instagramTokenExpiresAt || null,
    });
  } catch (err) {
    console.error("Admin Instagram GET error:", err);
    return NextResponse.json(
      {
        error: "Failed to load Instagram feed",
        posts: [],
        handle: "@ashish_sharma_lara",
        tokenConfigured: Boolean(process.env.INSTAGRAM_ACCESS_TOKEN?.trim()),
        oauthConnected: false,
        appConfigured,
        callbackUrl,
        connectedAt: null,
        expiresAt: null,
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const image = String(body?.image ?? "").trim();
    if (!image) {
      return NextResponse.json({ error: "Cover image is required." }, { status: 400 });
    }
    const rawType = String(body?.mediaType ?? "IMAGE").toUpperCase();
    const mediaType = VALID_MEDIA.has(rawType) ? rawType : "IMAGE";

    await connectDB();
    const created = await InstagramPost.create({
      caption: String(body?.caption ?? "").trim().slice(0, 300),
      image,
      permalink: sanitizePermalink(body?.permalink),
      mediaType,
      likes: Math.max(0, Math.round(Number(body?.likes) || 0)),
      displayOrder: Math.round(Number(body?.displayOrder) || 0),
      isActive: body?.isActive !== false,
    });

    revalidateCacheTags([CACHE_TAGS.instagram, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "create", "instagram", created.caption || "Instagram post");
    return NextResponse.json({ post: created }, { status: 201 });
  } catch (err) {
    console.error("Admin Instagram POST error:", err);
    return NextResponse.json({ error: "Failed to create post." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const id = String(body?.id ?? body?._id ?? "").trim();
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid post id." }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (body?.caption !== undefined) updates.caption = String(body.caption).trim().slice(0, 300);
    if (body?.image !== undefined && String(body.image).trim()) updates.image = String(body.image).trim();
    if (body?.permalink !== undefined) updates.permalink = sanitizePermalink(body.permalink);
    if (body?.mediaType !== undefined) {
      const t = String(body.mediaType).toUpperCase();
      if (VALID_MEDIA.has(t)) updates.mediaType = t;
    }
    if (body?.likes !== undefined) updates.likes = Math.max(0, Math.round(Number(body.likes) || 0));
    if (body?.displayOrder !== undefined) updates.displayOrder = Math.round(Number(body.displayOrder) || 0);
    if (body?.isActive !== undefined) updates.isActive = Boolean(body.isActive);

    await connectDB();
    const updated = await InstagramPost.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ error: "Post not found." }, { status: 404 });
    }
    revalidateCacheTags([CACHE_TAGS.instagram, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "update", "instagram", updated.caption || id);
    return NextResponse.json({ post: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update post." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const rawHandle = String(body?.handle ?? "@ashish_sharma_lara").trim().slice(0, 60);
    const handle = rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`;

    await connectDB();
    await Setting.findOneAndUpdate(
      { key: "global" },
      { $set: { instagramHandle: handle }, $setOnInsert: { key: "global" } },
      { upsert: true }
    );
    revalidateCacheTags([CACHE_TAGS.instagram, CACHE_TAGS.settings, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "update", "instagram-handle", handle);
    return NextResponse.json({ ok: true, handle });
  } catch {
    return NextResponse.json({ error: "Failed to save Instagram handle." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid post id." }, { status: 400 });
    }
    await connectDB();
    const deleted = await InstagramPost.findByIdAndDelete(id).lean();
    revalidateCacheTags([CACHE_TAGS.instagram, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "delete", "instagram", (deleted as any)?.caption || id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete post." }, { status: 500 });
  }
}
