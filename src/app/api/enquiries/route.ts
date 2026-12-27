import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Enquiry } from "@/models";
import { getSession } from "@/lib/auth";
import { ENQUIRY_SOURCES, isValidEmail, normalizeEmail } from "@/lib/validators";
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
    const body = (await req.json().catch(() => null)) ?? {};
    const session = await getSession();
    const customerName = String(body?.customerName || session?.name || "Guest Traveler").trim().slice(0, 120);
    const customerEmail = normalizeEmail(body?.customerEmail || session?.email || "");
    if (!customerName || !isValidEmail(customerEmail)) {
      return NextResponse.json(
        { error: "Please provide a valid name and email address." },
        { status: 400 }
      );
    }

    const rawSource = String(body?.source ?? "quick_enquiry");
    const source = ENQUIRY_SOURCES.has(rawSource) ? rawSource : "quick_enquiry";
    const referenceCode = generateRef("ENQ");

    try {
      await connectDB();
      const created = await Enquiry.create({
        referenceCode,
        userId: session?.id,
        source,
        customerName,
        customerEmail,
        customerPhone: String(body?.customerPhone ?? "").trim().slice(0, 30),
        destination: String(body?.destination ?? "").trim().slice(0, 120),
        title: String(body?.title || `Trip Enquiry — ${body?.destination || "Custom Holiday"}`).trim().slice(0, 180),
        subtitle: String(body?.subtitle ?? "").trim().slice(0, 240),
        routeSummary: String(body?.routeSummary || body?.destination || "").trim().slice(0, 240),
        coverImage: String(body?.coverImage || "/images/figma/raw_20.png"),
        startDate: String(body?.startDate ?? ""),
        endDate: String(body?.endDate ?? ""),
        nights: Math.max(1, Math.min(60, Math.floor(Number(body?.nights) || 4))),
        days: Math.max(1, Math.min(61, Math.floor(Number(body?.days) || 5))),
        pax: {
          adults: Math.max(1, Math.min(50, Math.floor(Number(body?.pax?.adults) || 2))),
          children: Math.max(0, Math.min(50, Math.floor(Number(body?.pax?.children) || 0))),
          infants: Math.max(0, Math.min(20, Math.floor(Number(body?.pax?.infants) || 0))),
          seniorCitizens: Math.max(0, Math.min(50, Math.floor(Number(body?.pax?.seniorCitizens) || 0))),
        },
        message: String(body?.message ?? "").trim().slice(0, 2000),
        quotedPriceBase: Math.max(0, Number(body?.quotedPriceBase) || 0),
        itineraryDays: Array.isArray(body?.itineraryDays) ? body.itineraryDays : [],
        status: "pending",
      });
      return NextResponse.json({ enquiry: created }, { status: 201 });
    } catch (err) {
      console.error("Enquiry creation error:", err);
      return NextResponse.json(
        { error: "Unable to submit your enquiry right now. Please try again shortly." },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid enquiry payload" }, { status: 400 });
  }
}
