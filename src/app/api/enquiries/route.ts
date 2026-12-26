import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Enquiry } from "@/models";
import { getSession } from "@/lib/auth";
import { generateRef } from "@/lib/utils";

export async function GET() {
  try {
    const session = await getSession();
    await connectDB();
    const query =
      session && (session.role === "admin" || session.role === "agent")
        ? {}
        : session
        ? { $or: [{ userId: session.id }, { customerEmail: session.email }] }
        : { referenceCode: "__none__" };
    const enquiries = await Enquiry.find(query).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ enquiries });
  } catch {
    return NextResponse.json({ enquiries: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const session = await getSession();
    const referenceCode = generateRef("ENQ");
    try {
      await connectDB();
      const created = await Enquiry.create({
        referenceCode,
        userId: session?.id,
        source: body.source || "quick_enquiry",
        customerName: body.customerName || session?.name || "Guest Traveler",
        customerEmail: body.customerEmail || session?.email || "guest@example.com",
        customerPhone: body.customerPhone || "",
        destination: body.destination || "",
        title: body.title || `Trip Enquiry — ${body.destination || "Custom Holiday"}`,
        subtitle: body.subtitle || "",
        routeSummary: body.routeSummary || body.destination || "",
        coverImage: body.coverImage || "/images/figma/raw_20.png",
        startDate: body.startDate || "",
        endDate: body.endDate || "",
        nights: Number(body.nights || 4),
        days: Number(body.days || 5),
        pax: body.pax || { adults: 2, children: 0, infants: 0, seniorCitizens: 0 },
        message: body.message || "",
        quotedPriceBase: Number(body.quotedPriceBase || 0),
        itineraryDays: body.itineraryDays || [],
        status: "pending",
      });
      return NextResponse.json({ enquiry: created }, { status: 201 });
    } catch {
      return NextResponse.json(
        {
          enquiry: { referenceCode, title: body.title || "Trip Enquiry", status: "pending" },
          offlinePreview: true,
        },
        { status: 201 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid enquiry payload" }, { status: 400 });
  }
}
