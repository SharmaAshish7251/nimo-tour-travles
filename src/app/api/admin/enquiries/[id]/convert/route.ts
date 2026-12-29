import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import {
  buildBookingConfirmedEmail,
  getEmailBrandContext,
} from "@/lib/emailTemplates";
import { sendEmailNotification } from "@/lib/notifications";
import { isValidObjectId } from "@/lib/validators";
import { Enquiry, Booking } from "@/models";
import { generateRef } from "@/lib/utils";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid enquiry ID." }, { status: 400 });
    }
    await connectDB();
    const enquiry = await Enquiry.findById(id);
    if (!enquiry) {
      return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
    }
    if (enquiry.status === "converted" || enquiry.convertedBookingId) {
      return NextResponse.json(
        { error: "This enquiry has already been converted to a booking." },
        { status: 409 }
      );
    }

    const booking = await Booking.create({
      referenceCode: generateRef("BK"),
      userId: enquiry.userId,
      enquiryId: String(enquiry._id),
      customerName: enquiry.customerName,
      customerEmail: enquiry.customerEmail,
      customerPhone: enquiry.customerPhone,
      assignedAgentName: enquiry.assignedAgentName || auth.session.name,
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
      totalPriceBase: enquiry.quotedPriceBase || 0,
      paidAmountBase: 0,
      pax: enquiry.pax,
      itineraryDays: enquiry.itineraryDays,
      travellers: enquiry.travellers,
      communication: enquiry.communication,
      notes: enquiry.notes,
    });
    enquiry.status = "converted";
    enquiry.convertedBookingId = String(booking._id);
    await enquiry.save();
    await logAdminAction(
      auth.session,
      "convert",
      "enquiry",
      `${enquiry.referenceCode} -> ${booking.referenceCode}`
    );
    if (enquiry.customerEmail) {
      const brand = await getEmailBrandContext();
      const { subject, html } = buildBookingConfirmedEmail(brand, {
        customerName: String(enquiry.customerName || "Traveler"),
        enquiryRef: String(enquiry.referenceCode || ""),
        bookingRef: String(booking.referenceCode || ""),
        tripTitle: String(booking.title || "Custom Holiday"),
        routeSummary: String(booking.routeSummary || ""),
        startDate: String(booking.startDate || ""),
        endDate: String(booking.endDate || ""),
        nights: Number(booking.nights) || undefined,
        days: Number(booking.days) || undefined,
      });
      void sendEmailNotification({ to: String(enquiry.customerEmail), subject, html });
    }
    return NextResponse.json({ booking, enquiry });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Conversion failed" }, { status: 500 });
  }
}
