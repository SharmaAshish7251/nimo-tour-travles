import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => null)) ?? {};
    await connectDB();

    const update: Record<string, unknown> = {};
    if (body?.status) update.status = String(body.status);
    if (body?.paymentStatus) update.paymentStatus = String(body.paymentStatus);
    if (body?.paidAmountBase !== undefined) {
      update.paidAmountBase = Math.max(0, Number(body.paidAmountBase) || 0);
    }
    if (body?.assignedAgentName) {
      update.assignedAgentName = String(body.assignedAgentName);
    }

    const updated = await Booking.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    return NextResponse.json({ booking: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 });
  }
}
