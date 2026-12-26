import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Enquiry } from "@/models";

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
    if (body?.quotedPriceBase !== undefined) {
      update.quotedPriceBase = Math.max(0, Number(body.quotedPriceBase) || 0);
    }
    if (body?.assignedAgentName) {
      update.assignedAgentName = String(body.assignedAgentName);
    }

    const updated = await Enquiry.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
    if (!updated) {
      return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
    }
    return NextResponse.json({ enquiry: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update enquiry" }, { status: 500 });
  }
}
