import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import {
  buildEnquiryReplyEmail,
  buildStatusUpdateEmail,
  getEmailBrandContext,
} from "@/lib/emailTemplates";
import { sendEmailNotification } from "@/lib/notifications";
import { BOOKING_STATUSES, isValidObjectId, PAYMENT_STATUSES } from "@/lib/validators";
import { Booking } from "@/models";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
    }
    const body = (await req.json().catch(() => null)) ?? {};
    await connectDB();

    const setFields: Record<string, unknown> = {};
    const pushFields: Record<string, unknown> = {};

    if (body?.status !== undefined) {
      const s = String(body.status);
      if (!BOOKING_STATUSES.has(s)) {
        return NextResponse.json({ error: "Invalid booking status." }, { status: 400 });
      }
      setFields.status = s;
    }
    if (body?.paymentStatus !== undefined) {
      const ps = String(body.paymentStatus);
      if (!PAYMENT_STATUSES.has(ps)) {
        return NextResponse.json({ error: "Invalid payment status." }, { status: 400 });
      }
      setFields.paymentStatus = ps;
    }
    if (body?.paidAmountBase !== undefined) {
      setFields.paidAmountBase = Math.max(0, Number(body.paidAmountBase) || 0);
    }
    if (body?.assignedAgentName !== undefined) {
      setFields.assignedAgentName = String(body.assignedAgentName).trim().slice(0, 100);
    }
    if (Array.isArray(body?.flights)) setFields.flights = body.flights;
    if (Array.isArray(body?.transfers)) setFields.transfers = body.transfers;
    if (Array.isArray(body?.visaItems)) setFields.visaItems = body.visaItems;
    if (Array.isArray(body?.insuranceItems)) setFields.insuranceItems = body.insuranceItems;

    if (body?.addMessage && String(body.addMessage).trim()) {
      pushFields.communication = {
        id: `msg-${Date.now()}`,
        senderName: auth.session.name,
        senderRole: auth.session.role === "admin" ? "admin" : "agent",
        message: String(body.addMessage).trim().slice(0, 2000),
        createdAt: new Date().toLocaleString("en-IN"),
      };
    }

    if (body?.addNote?.content && String(body.addNote.content).trim()) {
      pushFields.notes = {
        id: `note-${Date.now()}`,
        authorName: auth.session.name,
        authorRole: auth.session.role === "admin" ? "admin" : "agent",
        visibility: body.addNote.visibility === "internal" ? "internal" : "shared",
        content: String(body.addNote.content).trim().slice(0, 2000),
        createdAt: new Date().toLocaleString("en-IN"),
      };
    }

    const mongoUpdate: Record<string, unknown> = {};
    if (Object.keys(setFields).length > 0) mongoUpdate.$set = setFields;
    if (Object.keys(pushFields).length > 0) mongoUpdate.$push = pushFields;
    if (Object.keys(mongoUpdate).length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    const updated = await Booking.findByIdAndUpdate(id, mongoUpdate, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    const summary = body?.addMessage
      ? `reply on ${updated.referenceCode}`
      : body?.addNote?.content
      ? `note on ${updated.referenceCode}`
      : updated.referenceCode;
    await logAdminAction(auth.session, "update", "booking", summary);
    if (body?.addMessage && updated.customerEmail) {
      const brand = await getEmailBrandContext();
      const { subject, html } = buildEnquiryReplyEmail(brand, {
        customerName: String(updated.customerName || "Traveler"),
        referenceCode: String(updated.referenceCode || ""),
        tripTitle: String(updated.title || "Custom Holiday"),
        message: String(body.addMessage).trim(),
        agentName: auth.session.name,
        kind: "booking",
      });
      void sendEmailNotification({ to: String(updated.customerEmail), subject, html });
    } else if (body?.status && updated.customerEmail) {
      const brand = await getEmailBrandContext();
      const { subject, html } = buildStatusUpdateEmail(brand, {
        customerName: String(updated.customerName || "Traveler"),
        kind: "booking",
        referenceCode: String(updated.referenceCode || ""),
        tripTitle: String(updated.title || "Custom Holiday"),
        status: String(updated.status || ""),
        routeSummary: String(updated.routeSummary || ""),
        startDate: String(updated.startDate || ""),
      });
      void sendEmailNotification({ to: String(updated.customerEmail), subject, html });
    }
    return NextResponse.json({ booking: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid booking ID." }, { status: 400 });
    }
    await connectDB();
    const deleted = await Booking.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    await logAdminAction(auth.session, "delete", "booking", deleted.referenceCode || id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete booking" }, { status: 500 });
  }
}
