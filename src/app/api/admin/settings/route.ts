import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { Setting } from "@/models";
import { normalizePricingConfig } from "@/lib/pricing";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    await connectDB();

    const update: Record<string, unknown> = {};
    if (body?.brandName) update.brandName = String(body.brandName).trim();
    if (body?.baseCurrency) update.baseCurrency = String(body.baseCurrency).trim();
    if (body?.contactEmail) update.contactEmail = String(body.contactEmail).trim();
    if (body?.contactPhone) update.contactPhone = String(body.contactPhone).trim();
    if (body?.pricingConfig) {
      update.pricingConfig = normalizePricingConfig(body.pricingConfig);
    }

    const updated = await Setting.findOneAndUpdate(
      { key: "global" },
      { $set: update, $setOnInsert: { key: "global" } },
      { upsert: true, new: true }
    ).lean();

    revalidateCacheTags([CACHE_TAGS.settings, CACHE_TAGS.planner, CACHE_TAGS.home]);
    return NextResponse.json({
      settings: updated,
      pricingConfig: normalizePricingConfig(updated?.pricingConfig),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
