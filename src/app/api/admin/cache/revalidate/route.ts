import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/adminAuth";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function POST() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  const allTags = Object.values(CACHE_TAGS);
  revalidateCacheTags(allTags);
  return NextResponse.json({ ok: true, revalidated: allTags });
}
