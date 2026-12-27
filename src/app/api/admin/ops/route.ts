import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { Booking, Enquiry } from "@/models";
import {
  BOOKING_STATUSES,
  ENQUIRY_STATUSES,
  isValidEmail,
  normalizeEmail,
  PAYMENT_STATUSES,
} from "@/lib/validators";
import { generateRef } from "@/lib/utils";

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const kind = body?.kind === "booking" ? "booking" : body?.kind === "enquiry" ? "enquiry" : null;
    if (!kind) {
      return NextResponse.json({ error: "Invalid record kind (booking or enquiry)." }, { status: 400 });
    }

    const customerName = String(body?.customerName ?? "").trim().slice(0, 120);
    const customerEmail = normalizeEmail(body?.customerEmail);
    const customerPhone = String(body?.customerPhone ?? "").trim().slice(0, 30);
    const title = String(body?.title ?? "").trim().slice(0, 180);
    const destination = String(body?.destination ?? "").trim().slice(0, 120);
    const today = new Date().toISOString().slice(0, 10);
    const startDate = String(body?.startDate || today);
    const nights = Math.max(1, Math.min(60, Math.floor(Number(body?.nights) || 4)));
    const days = nights + 1;
    const endDate =
      String(body?.endDate || "").trim() ||
      new Date(new Date(`${startDate}T00:00:00Z`).getTime() + nights * 86400000)
        .toISOString()
        .slice(0, 10);

    if (!customerName || !isValidEmail(customerEmail) || !title) {
      return NextResponse.json(
        { error: "Customer name, valid email, and trip title are required." },
        { status: 400 }
      );
    }

    const pax = {
      adults: Math.max(1, Math.min(50, Math.floor(Number(body?.adults) || 2))),
      children: Math.max(0, Math.min(50, Math.floor(Number(body?.children) || 0))),
      infants: Math.max(0, Math.min(20, Math.floor(Number(body?.infants) || 0))),
      seniorCitizens: Math.max(0, Math.min(50, Math.floor(Number(body?.seniorCitizens) || 0))),
    };

    const assignedAgentName = String(body?.assignedAgentName || auth.session.name).trim().slice(0, 100);
    const amount = Math.max(0, Math.round(Number(body?.amount) || 0));

    await connectDB();

    if (kind === "enquiry") {
      const status = ENQUIRY_STATUSES.has(String(body?.status)) ? String(body.status) : "pending";
      const created = await Enquiry.create({
        referenceCode: generateRef("ENQ"),
        source: "quick_enquiry",
        customerName,
        customerEmail,
        customerPhone,
        destination,
        title,
        routeSummary: destination,
        startDate,
        endDate,
        nights,
        days,
        pax,
        message: String(body?.notes ?? "").trim().slice(0, 2000),
        quotedPriceBase: amount,
        status,
        assignedAgentName,
      });
      await logAdminAction(auth.session, "create", "enquiry", `${created.referenceCode} (manual)`);
      return NextResponse.json({ enquiry: created }, { status: 201 });
    }

    const status = BOOKING_STATUSES.has(String(body?.status)) ? String(body.status) : "upcoming";
    const paymentStatus = PAYMENT_STATUSES.has(String(body?.paymentStatus))
      ? String(body.paymentStatus)
      : "unpaid";
    const paidAmountBase = Math.max(0, Math.min(amount, Math.round(Number(body?.paidAmount) || 0)));

    const created = await Booking.create({
      referenceCode: generateRef("BK"),
      customerName,
      customerEmail,
      customerPhone,
      assignedAgentName,
      title,
      routeSummary: destination,
      startDate,
      endDate,
      nights,
      days,
      status,
      paymentStatus,
      totalPriceBase: amount,
      paidAmountBase,
      pax,
    });
    await logAdminAction(auth.session, "create", "booking", `${created.referenceCode} (manual)`);
    return NextResponse.json({ booking: created }, { status: 201 });
  } catch (err) {
    console.error("Manual ops create error:", err);
    return NextResponse.json({ error: "Failed to create record." }, { status: 500 });
  }
}
