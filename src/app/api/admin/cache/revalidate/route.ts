import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function POST() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const allTags = Object.values(CACHE_TAGS);
    revalidateCacheTags(allTags);
    await logAdminAction(auth.session, "revalidate", "cache", allTags.join(", "));
    return NextResponse.json({ ok: true, revalidated: allTags });
  } catch (err) {
    console.error("Cache revalidate error:", err);
    return NextResponse.json({ error: "Failed to revalidate caches." }, { status: 500 });
  }
}
