import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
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
    if (body?.brandName !== undefined) update.brandName = String(body.brandName).trim();
    if (body?.baseCurrency !== undefined) update.baseCurrency = String(body.baseCurrency).trim();
    if (body?.contactEmail !== undefined) update.contactEmail = String(body.contactEmail).trim();
    if (body?.contactPhone !== undefined) update.contactPhone = String(body.contactPhone).trim();
    if (body?.whatsappNumber !== undefined) update.whatsappNumber = String(body.whatsappNumber).trim();
    if (body?.siteUrl !== undefined) update.siteUrl = String(body.siteUrl).trim();
    if (body?.gstNumber !== undefined) update.gstNumber = String(body.gstNumber).trim();
    if (body?.invoiceFooter !== undefined) update.invoiceFooter = String(body.invoiceFooter).trim();
    if (body?.address !== undefined) update.address = String(body.address).trim();
    if (body?.pricingConfig) {
      update.pricingConfig = normalizePricingConfig(body.pricingConfig);
    }

    const updated = await Setting.findOneAndUpdate(
      { key: "global" },
      { $set: update, $setOnInsert: { key: "global" } },
      { upsert: true, new: true }
    ).lean();

    revalidateCacheTags([CACHE_TAGS.settings, CACHE_TAGS.planner, CACHE_TAGS.home]);
    await logAdminAction(
      auth.session,
      "update",
      "settings",
      Object.keys(update).join(", ") || "global"
    );
    return NextResponse.json({
      settings: updated,
      pricingConfig: normalizePricingConfig(updated?.pricingConfig),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
