import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { CustomTrip } from "@/models";
import { getSession } from "@/lib/auth";
import { generateRef, slugify } from "@/lib/utils";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const session = await getSession();
    const shareSlug = `${slugify(body.name || "my-trip")}-${generateRef("TRIP").toLowerCase()}`;
    try {
      await connectDB();
      const trip = await CustomTrip.create({
        ...body,
        userId: session?.id,
        shareSlug,
      });
      return NextResponse.json({ trip }, { status: 201 });
    } catch {
      return NextResponse.json({ trip: { ...body, shareSlug }, offlinePreview: true }, { status: 201 });
    }
  } catch {
    return NextResponse.json({ error: "Failed to save trip" }, { status: 400 });
  }
}
