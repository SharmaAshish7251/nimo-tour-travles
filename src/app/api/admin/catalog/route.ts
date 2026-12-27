import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { isValidObjectId } from "@/lib/validators";
import { Hotel, Activity, Transfer } from "@/models";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

type CatalogKind = "hotel" | "activity" | "transfer";

function parseKind(raw: unknown): CatalogKind | null {
  const k = String(raw ?? "").toLowerCase();
  if (k === "hotel" || k === "activity" || k === "transfer") return k;
  return null;
}

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const [hotels, activities, transfers] = await Promise.all([
      Hotel.find().sort({ city: 1, starRating: -1, name: 1 }).lean(),
      Activity.find().sort({ city: 1, name: 1 }).lean(),
      Transfer.find().sort({ city: 1, title: 1 }).lean(),
    ]);
    return NextResponse.json({
      hotels: Array.isArray(hotels) ? hotels : [],
      activities: Array.isArray(activities) ? activities : [],
      transfers: Array.isArray(transfers) ? transfers : [],
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to load catalog items", hotels: [], activities: [], transfers: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const kind = parseKind(body?.kind);
    if (!kind) {
      return NextResponse.json({ error: "Invalid catalog kind (hotel, activity, or transfer)" }, { status: 400 });
    }

    await connectDB();
    let created: unknown = null;

    if (kind === "hotel") {
      const name = String(body?.name ?? "").trim();
      const city = String(body?.city ?? "").trim();
      if (!name || !city) {
        return NextResponse.json({ error: "Hotel name and city are required" }, { status: 400 });
      }
      const amenities = Array.isArray(body?.amenities)
        ? body.amenities.map((a: unknown) => String(a ?? "").trim()).filter(Boolean)
        : String(body?.amenities ?? "")
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean);
      created = await Hotel.create({
        name,
        city,
        country: String(body?.country ?? city).trim() || city,
        starRating: Math.min(5, Math.max(1, Math.round(Number(body?.starRating) || 4))),
        address: String(body?.address ?? "").trim(),
        image: String(body?.image ?? "").trim() || "/images/figma/raw_15.png",
        images: Array.isArray(body?.images) ? body.images : [],
        amenities,
        pricePerNightBase: Math.max(0, Math.round(Number(body?.pricePerNightBase) || 0)),
        rating: Math.min(5, Math.max(1, Number(body?.rating) || 4.5)),
        isActive: body?.isActive !== false,
      });
    } else if (kind === "activity") {
      const name = String(body?.name ?? "").trim();
      const city = String(body?.city ?? "").trim();
      if (!name || !city) {
        return NextResponse.json({ error: "Activity name and city are required" }, { status: 400 });
      }
      created = await Activity.create({
        name,
        city,
        country: String(body?.country ?? city).trim() || city,
        category: String(body?.category ?? "Sightseeing").trim() || "Sightseeing",
        durationHours: Math.max(1, Math.round(Number(body?.durationHours) || 3)),
        image: String(body?.image ?? "").trim() || "/images/figma/raw_12.png",
        description: String(body?.description ?? "").trim(),
        pricePerPersonBase: Math.max(0, Math.round(Number(body?.pricePerPersonBase) || 0)),
        rating: Math.min(5, Math.max(1, Number(body?.rating) || 4.6)),
        isPopular: Boolean(body?.isPopular),
        isActive: body?.isActive !== false,
      });
    } else {
      const title = String(body?.title ?? "").trim();
      const city = String(body?.city ?? "").trim();
      if (!title || !city) {
        return NextResponse.json({ error: "Transfer title and city are required" }, { status: 400 });
      }
      const mode = String(body?.transferMode ?? "private");
      const validMode = ["private", "shared", "ferry", "flight"].includes(mode) ? mode : "private";
      created = await Transfer.create({
        title,
        city,
        vehicleType: String(body?.vehicleType ?? "Sedan").trim() || "Sedan",
        transferMode: validMode,
        capacity: Math.max(1, Math.round(Number(body?.capacity) || 4)),
        description: String(body?.description ?? "").trim(),
        image: String(body?.image ?? "").trim() || "/images/figma/raw_19.png",
        priceBase: Math.max(0, Math.round(Number(body?.priceBase) || 0)),
      });
    }

    revalidateCacheTags([CACHE_TAGS.planner, CACHE_TAGS.home]);
    const label = (created as any)?.name || (created as any)?.title || kind;
    await logAdminAction(auth.session, "create", kind, String(label));
    return NextResponse.json({ item: created, kind }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to create catalog item" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const kind = parseKind(body?.kind);
    const id = String(body?.id ?? body?._id ?? "").trim();
    if (!kind || !isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid catalog kind or id" }, { status: 400 });
    }

    await connectDB();
    let updated: unknown = null;

    if (kind === "hotel") {
      const updates: Record<string, unknown> = {};
      if (body?.name !== undefined) updates.name = String(body.name).trim();
      if (body?.city !== undefined) updates.city = String(body.city).trim();
      if (body?.country !== undefined) updates.country = String(body.country).trim();
      if (body?.starRating !== undefined) updates.starRating = Math.min(5, Math.max(1, Math.round(Number(body.starRating) || 4)));
      if (body?.address !== undefined) updates.address = String(body.address).trim();
      if (body?.image !== undefined) updates.image = String(body.image).trim() || "/images/figma/raw_15.png";
      if (body?.amenities !== undefined) {
        updates.amenities = Array.isArray(body.amenities)
          ? body.amenities.map((a: unknown) => String(a ?? "").trim()).filter(Boolean)
          : String(body.amenities)
              .split(",")
              .map((a) => a.trim())
              .filter(Boolean);
      }
      if (body?.pricePerNightBase !== undefined) updates.pricePerNightBase = Math.max(0, Math.round(Number(body.pricePerNightBase) || 0));
      if (body?.rating !== undefined) updates.rating = Math.min(5, Math.max(1, Number(body.rating) || 4.5));
      if (body?.isActive !== undefined) updates.isActive = Boolean(body.isActive);
      updated = await Hotel.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    } else if (kind === "activity") {
      const updates: Record<string, unknown> = {};
      if (body?.name !== undefined) updates.name = String(body.name).trim();
      if (body?.city !== undefined) updates.city = String(body.city).trim();
      if (body?.country !== undefined) updates.country = String(body.country).trim();
      if (body?.category !== undefined) updates.category = String(body.category).trim() || "Sightseeing";
      if (body?.durationHours !== undefined) updates.durationHours = Math.max(1, Math.round(Number(body.durationHours) || 3));
      if (body?.image !== undefined) updates.image = String(body.image).trim() || "/images/figma/raw_12.png";
      if (body?.description !== undefined) updates.description = String(body.description).trim();
      if (body?.pricePerPersonBase !== undefined) updates.pricePerPersonBase = Math.max(0, Math.round(Number(body.pricePerPersonBase) || 0));
      if (body?.rating !== undefined) updates.rating = Math.min(5, Math.max(1, Number(body.rating) || 4.6));
      if (body?.isPopular !== undefined) updates.isPopular = Boolean(body.isPopular);
      if (body?.isActive !== undefined) updates.isActive = Boolean(body.isActive);
      updated = await Activity.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    } else {
      const updates: Record<string, unknown> = {};
      if (body?.title !== undefined) updates.title = String(body.title).trim();
      if (body?.city !== undefined) updates.city = String(body.city).trim();
      if (body?.vehicleType !== undefined) updates.vehicleType = String(body.vehicleType).trim() || "Sedan";
      if (body?.transferMode !== undefined && ["private", "shared", "ferry", "flight"].includes(String(body.transferMode))) {
        updates.transferMode = String(body.transferMode);
      }
      if (body?.capacity !== undefined) updates.capacity = Math.max(1, Math.round(Number(body.capacity) || 4));
      if (body?.description !== undefined) updates.description = String(body.description).trim();
      if (body?.image !== undefined) updates.image = String(body.image).trim();
      if (body?.priceBase !== undefined) updates.priceBase = Math.max(0, Math.round(Number(body.priceBase) || 0));
      updated = await Transfer.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    }

    if (!updated) {
      return NextResponse.json({ error: "Catalog item not found" }, { status: 404 });
    }
    revalidateCacheTags([CACHE_TAGS.planner, CACHE_TAGS.home]);
    const label = (updated as any)?.name || (updated as any)?.title || id;
    await logAdminAction(auth.session, "update", kind, String(label));
    return NextResponse.json({ item: updated, kind });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to update catalog item" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const kind = parseKind(searchParams.get("kind"));
    const id = searchParams.get("id");
    if (!kind || !isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid kind or id" }, { status: 400 });
    }
    await connectDB();
    let deleted: any = null;
    if (kind === "hotel") deleted = await Hotel.findByIdAndDelete(id).lean();
    else if (kind === "activity") deleted = await Activity.findByIdAndDelete(id).lean();
    else deleted = await Transfer.findByIdAndDelete(id).lean();

    revalidateCacheTags([CACHE_TAGS.planner, CACHE_TAGS.home]);
    await logAdminAction(auth.session, "delete", kind, String(deleted?.name || deleted?.title || id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
