import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { Setting } from "@/models";
import { CACHE_TAGS, PUBLIC_CACHE_HEADER, revalidateCacheTags } from "@/lib/cache";
import { logAdminAction } from "@/lib/audit";
import {
  getDefaultSiteLayout,
  normalizeSiteLayout,
} from "@/lib/siteLayoutDefaults";

export async function GET() {
  try {
    await connectDB();
    const doc: any = await Setting.findOne({ key: "global" }).lean();
    const layout = normalizeSiteLayout(doc?.headerConfig, doc?.footerConfig);
    if (!layout.footer.whatsappNumber && doc?.whatsappNumber) {
      layout.footer.whatsappNumber = String(doc.whatsappNumber).trim();
    }
    return NextResponse.json(layout, {
      headers: { "Cache-Control": PUBLIC_CACHE_HEADER },
    });
  } catch {
    return NextResponse.json(getDefaultSiteLayout());
  }
}

export async function PUT(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const layout = normalizeSiteLayout(body?.header, body?.footer);

    await connectDB();
    await Setting.findOneAndUpdate(
      { key: "global" },
      {
        $set: {
          headerConfig: layout.header,
          footerConfig: layout.footer,
          contactEmail: layout.footer.email,
          contactPhone: layout.footer.phone,
          address: layout.footer.address,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    revalidateCacheTags([CACHE_TAGS.settings, CACHE_TAGS.pages, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "Updated", "Header & Footer", layout.footer.brandName);
    try {
      revalidatePath("/", "layout");
    } catch {}

    return NextResponse.json(layout);
  } catch (err) {
    console.error("Failed to save site layout:", err);
    return NextResponse.json({ error: "Failed to save header & footer" }, { status: 500 });
  }
}

export async function POST() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const def = getDefaultSiteLayout();
    await connectDB();
    await Setting.findOneAndUpdate(
      { key: "global" },
      {
        $set: {
          headerConfig: def.header,
          footerConfig: def.footer,
        },
      },
      { upsert: true, new: true }
    );

    revalidateCacheTags([CACHE_TAGS.settings, CACHE_TAGS.pages, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "Reset to default", "Header & Footer", "Global Layout");
    try {
      revalidatePath("/", "layout");
    } catch {}

    return NextResponse.json(def);
  } catch {
    return NextResponse.json({ error: "Failed to reset header & footer" }, { status: 500 });
  }
}
