import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { Package, Destination, Blog, Hotel, Activity, Transfer, PageConfig } from "@/models";

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const ALLOWED_UPLOAD_FOLDERS = new Set(["packages", "catalog", "destinations", "blogs"]);

interface MediaItem {
  url: string;
  name: string;
  folder: string;
  sizeBytes: number;
  usageCount: number;
  deletable: boolean;
}

async function scanDir(
  absDir: string,
  urlPrefix: string,
  folder: string,
  deletable: boolean
): Promise<Omit<MediaItem, "usageCount">[]> {
  try {
    const entries = await fs.readdir(absDir, { withFileTypes: true });
    const out: Omit<MediaItem, "usageCount">[] = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!IMAGE_EXT.has(ext)) continue;
      const fullPath = path.join(absDir, entry.name);
      const stat = await fs.stat(fullPath).catch(() => null);
      out.push({
        url: `${urlPrefix}/${entry.name}`,
        name: entry.name,
        folder,
        sizeBytes: stat?.size ?? 0,
        deletable,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function collectUsedUrls(): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const bump = (raw: unknown) => {
    const s = String(raw ?? "").trim();
    if (!s || (!s.startsWith("/uploads/") && !s.startsWith("/images/figma/"))) return;
    counts.set(s, (counts.get(s) ?? 0) + 1);
  };

  try {
    await connectDB();
    const [packages, destinations, blogs, hotels, activities, transfers, pages] = await Promise.all([
      Package.find({}, "coverImage gallery itineraryDays.items.image").lean(),
      Destination.find({}, "heroImage thumbnail").lean(),
      Blog.find({}, "coverImage").lean(),
      Hotel.find({}, "image images").lean(),
      Activity.find({}, "image").lean(),
      Transfer.find({}, "image").lean(),
      PageConfig.find({}, "ogImage sections.image").lean(),
    ]);

    for (const p of packages as any[]) {
      bump(p?.coverImage);
      for (const g of Array.isArray(p?.gallery) ? p.gallery : []) bump(g);
      for (const d of Array.isArray(p?.itineraryDays) ? p.itineraryDays : []) {
        for (const it of Array.isArray(d?.items) ? d.items : []) bump(it?.image);
      }
    }
    for (const d of destinations as any[]) {
      bump(d?.heroImage);
      bump(d?.thumbnail);
    }
    for (const b of blogs as any[]) bump(b?.coverImage);
    for (const h of hotels as any[]) {
      bump(h?.image);
      for (const img of Array.isArray(h?.images) ? h.images : []) bump(img);
    }
    for (const a of activities as any[]) bump(a?.image);
    for (const t of transfers as any[]) bump(t?.image);
    for (const pg of pages as any[]) {
      bump(pg?.ogImage);
      for (const sec of Array.isArray(pg?.sections) ? pg.sections : []) bump(sec?.image);
    }
  } catch {
    // Graceful fallback with zero counts when DB is unavailable
  }

  return counts;
}

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const pub = path.join(process.cwd(), "public");
    const [packages, catalog, destinations, blogs, figma, usageMap] = await Promise.all([
      scanDir(path.join(pub, "uploads", "packages"), "/uploads/packages", "packages", true),
      scanDir(path.join(pub, "uploads", "catalog"), "/uploads/catalog", "catalog", true),
      scanDir(path.join(pub, "uploads", "destinations"), "/uploads/destinations", "destinations", true),
      scanDir(path.join(pub, "uploads", "blogs"), "/uploads/blogs", "blogs", true),
      scanDir(path.join(pub, "images", "figma"), "/images/figma", "library", false),
      collectUsedUrls(),
    ]);

    const items: MediaItem[] = [...packages, ...catalog, ...destinations, ...blogs, ...figma].map(
      (item) => ({
        ...item,
        usageCount: usageMap.get(item.url) ?? 0,
      })
    );

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const rawUrl = String(searchParams.get("url") ?? "").trim();
    if (!rawUrl.startsWith("/uploads/")) {
      return NextResponse.json(
        { error: "Only uploaded files inside /uploads/ can be deleted." },
        { status: 400 }
      );
    }

    const parts = rawUrl.replace(/^\/uploads\//, "").split("/");
    if (parts.length !== 2) {
      return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
    }
    const [folder, fileName] = parts;
    if (!ALLOWED_UPLOAD_FOLDERS.has(folder)) {
      return NextResponse.json({ error: "Invalid upload folder." }, { status: 400 });
    }
    if (!fileName || fileName.includes("..") || fileName.includes("\\") || fileName.includes("/")) {
      return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
    }

    const uploadsRoot = path.resolve(process.cwd(), "public", "uploads", folder);
    const targetPath = path.resolve(uploadsRoot, fileName);
    if (!targetPath.startsWith(uploadsRoot + path.sep)) {
      return NextResponse.json({ error: "Invalid resolved path." }, { status: 400 });
    }

    await fs.unlink(targetPath);
    await logAdminAction(auth.session, "delete", "media", `${folder}/${fileName}`);
    return NextResponse.json({ ok: true, deleted: rawUrl });
  } catch (err: any) {
    if (err?.code === "ENOENT") {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }
    console.error("Media delete error:", err);
    return NextResponse.json({ error: "Failed to delete media file." }, { status: 500 });
  }
}
