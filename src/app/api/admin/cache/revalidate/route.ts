import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function POST() {
  const session = await getSession();
  if (session && session.role === "customer") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const allTags = Object.values(CACHE_TAGS);
  revalidateCacheTags(allTags);
  return NextResponse.json({ ok: true, revalidated: allTags });
}
