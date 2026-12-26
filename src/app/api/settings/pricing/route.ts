import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Setting } from "@/models";
import { DEFAULT_PRICING_CONFIG, normalizePricingConfig } from "@/lib/pricing";

export async function GET() {
  try {
    await connectDB();
    const doc = await Setting.findOne({ key: "global" }).lean();
    const pricingConfig = normalizePricingConfig(doc?.pricingConfig ?? DEFAULT_PRICING_CONFIG);
    return NextResponse.json(
      {
        pricingConfig,
        brandName: doc?.brandName || "NIMO-Travels",
        baseCurrency: doc?.baseCurrency || "INR",
        contactEmail: doc?.contactEmail || "info@nimotravels.com",
        contactPhone: doc?.contactPhone || "+91 12345 78901",
      },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch {
    return NextResponse.json({
      pricingConfig: DEFAULT_PRICING_CONFIG,
      brandName: "NIMO-Travels",
      baseCurrency: "INR",
      contactEmail: "info@nimotravels.com",
      contactPhone: "+91 12345 78901",
    });
  }
}
