import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { CustomTrip } from "@/models";
import { getSession } from "@/lib/auth";
import { CUSTOM_TRIP_ALLOWED_FIELDS, pickAllowedFields } from "@/lib/validators";
import { generateRef, slugify } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const rawBody = (await req.json().catch(() => null)) ?? {};
    const safe = pickAllowedFields<Record<string, any>>(rawBody, CUSTOM_TRIP_ALLOWED_FIELDS);
    const today = new Date().toISOString().slice(0, 10);

    if (safe.startDate && String(safe.startDate) < today) {
      return NextResponse.json(
        { error: "Back-date trip planning is not allowed. Please select today or a future date." },
        { status: 400 }
      );
    }
    if (safe.startDate && safe.endDate && String(safe.endDate) < String(safe.startDate)) {
      return NextResponse.json(
        { error: "End date cannot be earlier than start date." },
        { status: 400 }
      );
    }

    const session = await getSession();
    const tripName = String(safe.name ?? "My Trip").trim().slice(0, 160) || "My Trip";
    const shareSlug = `${slugify(tripName)}-${generateRef("TRIP").toLowerCase()}`;

    try {
      await connectDB();
      const trip = await CustomTrip.create({
        ...safe,
        name: tripName,
        description: String(safe.description ?? "").trim().slice(0, 1000),
        estimatedTotalBase: Math.max(0, Number(safe.estimatedTotalBase) || 0),
        status: "draft",
        userId: session?.id,
        shareSlug,
      });
      return NextResponse.json({ trip }, { status: 201 });
    } catch (err) {
      console.error("Failed to save custom trip:", err);
      return NextResponse.json(
        { error: "Unable to save your trip right now. Please try again shortly." },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Failed to save trip" }, { status: 400 });
  }
}
