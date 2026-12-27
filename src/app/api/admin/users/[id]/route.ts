import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { isValidObjectId, USER_ROLES } from "@/lib/validators";
import { User } from "@/models";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }
    const body = (await req.json().catch(() => null)) ?? {};
    const update: Record<string, unknown> = {};

    if (body?.role !== undefined) {
      const role = String(body.role);
      if (!USER_ROLES.has(role)) {
        return NextResponse.json({ error: "Invalid role value." }, { status: 400 });
      }
      if (id === auth.session.id && role !== "admin") {
        return NextResponse.json(
          { error: "You cannot demote your own admin account." },
          { status: 400 }
        );
      }
      update.role = role;
    }

    if (typeof body?.isActive === "boolean") {
      if (id === auth.session.id && body.isActive === false) {
        return NextResponse.json(
          { error: "You cannot deactivate your own admin account." },
          { status: 400 }
        );
      }
      update.isActive = body.isActive;
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    await connectDB();
    const updated = await User.findByIdAndUpdate(id, { $set: update }, { new: true })
      .select("-passwordHash")
      .lean();
    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await logAdminAction(
      auth.session,
      "update",
      "user",
      `${updated.email} (${Object.entries(update).map(([k, v]) => `${k}=${v}`).join(", ")})`
    );
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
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
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }
    if (id === auth.session.id) {
      return NextResponse.json(
        { error: "You cannot delete your own admin account." },
        { status: 400 }
      );
    }
    await connectDB();
    const deleted = await User.findByIdAndDelete(id).select("-passwordHash").lean();
    if (!deleted) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    await logAdminAction(auth.session, "delete", "user", String(deleted.email || id));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
  }
}
