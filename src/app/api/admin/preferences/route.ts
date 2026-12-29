import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import {
  getDefaultAdminLayout,
  normalizeAdminLayout,
} from "@/lib/adminLayoutDefaults";
import { User } from "@/models";

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const doc = await User.findById(auth.session.id)
      .select("adminLayout")
      .lean();
    const layout = normalizeAdminLayout((doc as any)?.adminLayout);
    return NextResponse.json({ layout });
  } catch (err) {
    console.error("Admin preferences GET error:", err);
    return NextResponse.json({ layout: getDefaultAdminLayout() });
  }
}

export async function PUT(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const layout = normalizeAdminLayout(body?.layout ?? body);

    await connectDB();
    const updated = await User.findByIdAndUpdate(
      auth.session.id,
      { $set: { adminLayout: layout } },
      { new: true }
    ).lean();
    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    await logAdminAction(auth.session, "update", "admin-layout", "Customized dashboard & sidebar");
    return NextResponse.json({ ok: true, layout });
  } catch (err) {
    console.error("Admin preferences PUT error:", err);
    return NextResponse.json(
      { error: "Failed to save layout preferences." },
      { status: 500 }
    );
  }
}

export async function POST() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const def = getDefaultAdminLayout();
    await connectDB();
    await User.findByIdAndUpdate(auth.session.id, {
      $set: { adminLayout: def },
    });
    await logAdminAction(auth.session, "reset", "admin-layout", "Reset to default layout");
    return NextResponse.json({ ok: true, layout: def });
  } catch (err) {
    console.error("Admin preferences POST reset error:", err);
    return NextResponse.json(
      { error: "Failed to reset layout preferences." },
      { status: 500 }
    );
  }
}
