import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models";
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
    const bookings = await Booking.find(query).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ bookings });
  } catch {
    return NextResponse.json({ bookings: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const today = new Date().toISOString().slice(0, 10);
    const defaultEnd = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    const startDate = String(body?.startDate || today);
    const endDate = String(body?.endDate || defaultEnd);

    if (startDate < today) {
      return NextResponse.json(
        { error: "Back-date booking is not allowed. Please select today or a future date." },
        { status: 400 }
      );
    }
    if (endDate < startDate) {
      return NextResponse.json(
        { error: "End date cannot be earlier than start date." },
        { status: 400 }
      );
    }

    const session = await getSession();
    const referenceCode = generateRef("BK");
    try {
      await connectDB();
      const created = await Booking.create({
        referenceCode,
        userId: session?.id,
        customerName: body.customerName || session?.name || "Ajay Khanna",
        customerEmail: body.customerEmail || session?.email || "ajay@example.com",
        customerPhone: body.customerPhone || "",
        packageSlug: body.packageSlug,
        title: body.title,
        subtitle: body.subtitle || "",
        routeSummary: body.routeSummary || "",
        coverImage: body.coverImage || "/images/figma/raw_20.png",
        nights: Number(body.nights || 4),
        days: Number(body.days || 5),
        startDate,
        endDate,
        status: "upcoming",
        paymentStatus: "partial",
        totalPriceBase: Number(body.totalPriceBase || 62983),
        paidAmountBase: Math.round(Number(body.totalPriceBase || 62983) * 0.25),
        pax: body.pax || { adults: 2, children: 0, infants: 0, seniorCitizens: 0 },
        itineraryDays: body.itineraryDays || [],
      });
      return NextResponse.json({ booking: created }, { status: 201 });
    } catch {
      return NextResponse.json(
        {
          booking: { referenceCode, title: body.title, status: "upcoming" },
          offlinePreview: true,
        },
        { status: 201 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid booking payload" }, { status: 400 });
  }
}
