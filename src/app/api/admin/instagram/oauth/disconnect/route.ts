import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";
import { Setting } from "@/models";

export async function POST() {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    await Setting.findOneAndUpdate(
      { key: "global" },
      {
        $set: { instagramAccessToken: "", instagramUserId: "" },
        $unset: { instagramTokenExpiresAt: "", instagramConnectedAt: "" },
      }
    );
    revalidateCacheTags([CACHE_TAGS.instagram, CACHE_TAGS.home, CACHE_TAGS.settings]);
    await logAdminAction(auth.session, "disconnect", "instagram", "OAuth disconnected");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to disconnect Instagram." }, { status: 500 });
  }
}
