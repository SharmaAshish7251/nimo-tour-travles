import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { detectImageMime } from "@/lib/validators";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_FOLDERS = new Set(["packages", "catalog", "destinations", "blogs"]);

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawFolder = String(formData.get("folder") ?? "packages").toLowerCase().trim();
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "packages";

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type?.toLowerCase() ?? "")) {
      return NextResponse.json(
        { error: "Unsupported format. Please upload JPG, PNG, or WebP." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File must be smaller than 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageMime(buffer);
    if (!detected) {
      return NextResponse.json(
        { error: "Invalid image file content. Only real JPG, PNG, or WebP images are accepted." },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
    await fs.mkdir(uploadDir, { recursive: true });

    const safeBase = (file.name || "cover")
      .replace(/\.[^/.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "cover";

    const fileName = `${Date.now()}-${safeBase}${detected.ext}`;
    const targetPath = path.join(uploadDir, fileName);

    await fs.writeFile(targetPath, buffer);
    await logAdminAction(auth.session, "upload", "media", `${folder}/${fileName}`);

    return NextResponse.json({
      url: `/uploads/${folder}/${fileName}`,
      fileName,
      sizeBytes: file.size,
      type: detected.mime,
    });
  } catch (err) {
    console.error("Image upload error:", err);
    return NextResponse.json({ error: "Failed to upload image." }, { status: 500 });
  }
}
