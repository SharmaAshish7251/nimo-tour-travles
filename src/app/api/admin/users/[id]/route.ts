import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { User } from "@/models";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await req.json().catch(() => null)) ?? {};
    const update: Record<string, unknown> = {};

    if (body?.role && ["admin", "agent", "customer"].includes(body.role)) {
      update.role = body.role;
    }
    if (typeof body?.isActive === "boolean") {
      update.isActive = body.isActive;
    }

    await connectDB();
    const updated = await User.findByIdAndUpdate(id, { $set: update }, { new: true })
      .select("-passwordHash")
      .lean();
    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}
