import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { Booking } from "@/models";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => null)) ?? {};
    await connectDB();

    const setFields: Record<string, unknown> = {};
    const pushFields: Record<string, unknown> = {};

    if (body?.status) setFields.status = String(body.status);
    if (body?.paymentStatus) setFields.paymentStatus = String(body.paymentStatus);
    if (body?.paidAmountBase !== undefined) {
      setFields.paidAmountBase = Math.max(0, Number(body.paidAmountBase) || 0);
    }
    if (body?.assignedAgentName !== undefined) {
      setFields.assignedAgentName = String(body.assignedAgentName);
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
        message: String(body.addMessage).trim(),
        createdAt: new Date().toLocaleString("en-IN"),
      };
    }

    if (body?.addNote?.content && String(body.addNote.content).trim()) {
      pushFields.notes = {
        id: `note-${Date.now()}`,
        authorName: auth.session.name,
        authorRole: auth.session.role === "admin" ? "admin" : "agent",
        visibility: body.addNote.visibility === "internal" ? "internal" : "shared",
        content: String(body.addNote.content).trim(),
        createdAt: new Date().toLocaleString("en-IN"),
      };
    }

    const mongoUpdate: Record<string, unknown> = {};
    if (Object.keys(setFields).length > 0) mongoUpdate.$set = setFields;
    if (Object.keys(pushFields).length > 0) mongoUpdate.$push = pushFields;

    const updated = await Booking.findByIdAndUpdate(id, mongoUpdate, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    return NextResponse.json({ booking: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 });
  }
}
