import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Enquiry, Booking } from "@/models";
import { generateRef } from "@/lib/utils";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await connectDB();
    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
    }
    const booking = await Booking.create({
      referenceCode: generateRef("BK"),
      userId: enquiry.userId,
      enquiryId: String(enquiry._id),
      customerName: enquiry.customerName,
      customerEmail: enquiry.customerEmail,
      customerPhone: enquiry.customerPhone,
      title: enquiry.title,
      subtitle: enquiry.subtitle,
      routeSummary: enquiry.routeSummary,
      coverImage: enquiry.coverImage || "/images/figma/raw_20.png",
      nights: enquiry.nights,
      days: enquiry.days,
      startDate: enquiry.startDate || new Date().toISOString().slice(0, 10),
      endDate: enquiry.endDate || new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      status: "upcoming",
      paymentStatus: "unpaid",
      totalPriceBase: enquiry.quotedPriceBase || 62983,
      paidAmountBase: 0,
      pax: enquiry.pax,
      itineraryDays: enquiry.itineraryDays,
      travellers: enquiry.travellers,
      communication: enquiry.communication,
    });
    enquiry.status = "converted";
    enquiry.convertedBookingId = String(booking._id);
    await enquiry.save();
    return NextResponse.json({ booking, enquiry });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Conversion failed" }, { status: 500 });
  }
}
