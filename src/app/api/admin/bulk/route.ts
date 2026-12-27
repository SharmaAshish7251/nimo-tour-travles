import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";
import { Booking, Enquiry, Package } from "@/models";
import {
  BOOKING_STATUSES,
  ENQUIRY_STATUSES,
  isValidObjectId,
  PACKAGE_STATUSES,
  PAYMENT_STATUSES,
} from "@/lib/validators";

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const entity = String(body?.entity ?? "");
    const rawIds: unknown[] = Array.isArray(body?.ids) ? body.ids : [];
    const ids = rawIds.map((id) => String(id)).filter((id) => isValidObjectId(id));

    if (ids.length === 0) {
      return NextResponse.json({ error: "Select at least one valid item." }, { status: 400 });
    }
    if (ids.length > 100) {
      return NextResponse.json({ error: "Maximum 100 items per bulk action." }, { status: 400 });
    }

    await connectDB();
    let modified = 0;
    let summary = "";

    if (entity === "enquiries") {
      const update: Record<string, unknown> = {};
      if (body?.status !== undefined) {
        if (!ENQUIRY_STATUSES.has(String(body.status))) {
          return NextResponse.json({ error: "Invalid enquiry status." }, { status: 400 });
        }
        update.status = String(body.status);
      }
      if (body?.assignedAgentName !== undefined && String(body.assignedAgentName).trim()) {
        update.assignedAgentName = String(body.assignedAgentName).trim().slice(0, 100);
      }
      if (Object.keys(update).length === 0) {
        return NextResponse.json({ error: "No update field provided." }, { status: 400 });
      }
      const res = await Enquiry.updateMany({ _id: { $in: ids } }, { $set: update });
      modified = res.modifiedCount ?? 0;
      summary = `${modified} enquiries (${Object.entries(update).map(([k, v]) => `${k}=${v}`).join(", ")})`;
    } else if (entity === "bookings") {
      const update: Record<string, unknown> = {};
      if (body?.status !== undefined) {
        if (!BOOKING_STATUSES.has(String(body.status))) {
          return NextResponse.json({ error: "Invalid booking status." }, { status: 400 });
        }
        update.status = String(body.status);
      }
      if (body?.paymentStatus !== undefined) {
        if (!PAYMENT_STATUSES.has(String(body.paymentStatus))) {
          return NextResponse.json({ error: "Invalid payment status." }, { status: 400 });
        }
        update.paymentStatus = String(body.paymentStatus);
      }
      if (Object.keys(update).length === 0) {
        return NextResponse.json({ error: "No update field provided." }, { status: 400 });
      }
      const res = await Booking.updateMany({ _id: { $in: ids } }, { $set: update });
      modified = res.modifiedCount ?? 0;
      summary = `${modified} bookings (${Object.entries(update).map(([k, v]) => `${k}=${v}`).join(", ")})`;
    } else if (entity === "packages") {
      const update: Record<string, unknown> = {};
      if (body?.status !== undefined) {
        if (!PACKAGE_STATUSES.has(String(body.status))) {
          return NextResponse.json({ error: "Invalid package status." }, { status: 400 });
        }
        update.status = String(body.status);
      }
      if (typeof body?.isPopular === "boolean") update.isPopular = body.isPopular;
      if (typeof body?.isBestseller === "boolean") update.isBestseller = body.isBestseller;
      if (Object.keys(update).length === 0) {
        return NextResponse.json({ error: "No update field provided." }, { status: 400 });
      }
      const res = await Package.updateMany({ _id: { $in: ids } }, { $set: update });
      modified = res.modifiedCount ?? 0;
      revalidateCacheTags([CACHE_TAGS.packages, CACHE_TAGS.home]);
      summary = `${modified} packages (${Object.entries(update).map(([k, v]) => `${k}=${v}`).join(", ")})`;
    } else {
      return NextResponse.json({ error: "Unsupported bulk entity." }, { status: 400 });
    }

    await logAdminAction(auth.session, "bulk-update", entity, summary);
    return NextResponse.json({ ok: true, modified });
  } catch (err) {
    console.error("Bulk update error:", err);
    return NextResponse.json({ error: "Bulk update failed." }, { status: 500 });
  }
}
