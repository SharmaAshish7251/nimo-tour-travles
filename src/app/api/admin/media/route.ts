import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAdminSession } from "@/lib/adminAuth";

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

interface MediaItem {
  url: string;
  name: string;
  folder: string;
  sizeBytes: number;
}

async function scanDir(absDir: string, urlPrefix: string, folder: string): Promise<MediaItem[]> {
  try {
    const entries = await fs.readdir(absDir, { withFileTypes: true });
    const out: MediaItem[] = [];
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
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const pub = path.join(process.cwd(), "public");
    const [packages, catalog, destinations, blogs, figma] = await Promise.all([
      scanDir(path.join(pub, "uploads", "packages"), "/uploads/packages", "packages"),
      scanDir(path.join(pub, "uploads", "catalog"), "/uploads/catalog", "catalog"),
      scanDir(path.join(pub, "uploads", "destinations"), "/uploads/destinations", "destinations"),
      scanDir(path.join(pub, "uploads", "blogs"), "/uploads/blogs", "blogs"),
      scanDir(path.join(pub, "images", "figma"), "/images/figma", "library"),
    ]);

    return NextResponse.json({
      items: [...packages, ...catalog, ...destinations, ...blogs, ...figma],
    });
  } catch {
    return NextResponse.json({ items: [] });
  }
}
