import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { connectDB } from "@/lib/db";
import {
  createSessionToken,
  getSession,
  getSessionCookieName,
} from "@/lib/auth";
import { detectImageMime, isValidObjectId } from "@/lib/validators";
import { User } from "@/models";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !isValidObjectId(session.id)) {
    return NextResponse.json(
      { error: "Please sign in to upload a profile photo." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(String(file.type ?? "").toLowerCase())) {
      return NextResponse.json(
        { error: "Unsupported format. Upload a JPG, PNG, or WebP image." },
        { status: 400 }
      );
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Profile photo must be smaller than 2 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageMime(buffer);
    if (!detected) {
      return NextResponse.json(
        { error: "Invalid image content. Only real JPG, PNG, or WebP files are allowed." },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "avatars");
    await fs.mkdir(uploadDir, { recursive: true });

    const fileName = `${session.id}-${Date.now()}${detected.ext}`;
    const targetPath = path.join(uploadDir, fileName);
    await fs.writeFile(targetPath, buffer);

    const avatarUrl = `/uploads/avatars/${fileName}`;

    await connectDB();
    const updated = await User.findByIdAndUpdate(
      session.id,
      { $set: { avatar: avatarUrl } },
      { new: true }
    )
      .select("-passwordHash")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "User account not found." }, { status: 404 });
    }

    const updatedSession = {
      id: String(updated._id),
      name: updated.name,
      email: updated.email,
      role: updated.role,
      avatar: updated.avatar || avatarUrl,
    };

    const token = await createSessionToken(updatedSession);
    const res = NextResponse.json({ avatar: avatarUrl, user: updatedSession });
    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Avatar upload error:", err);
    return NextResponse.json({ error: "Failed to upload avatar." }, { status: 500 });
  }
}
