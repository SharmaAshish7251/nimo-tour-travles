import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { isValidObjectId } from "@/lib/validators";
import { Faq } from "@/models";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";

export async function POST(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const question = String(body?.question ?? "").trim();
    const answer = String(body?.answer ?? "").trim();
    if (!question || !answer) {
      return NextResponse.json({ error: "Question and answer are required" }, { status: 400 });
    }
    await connectDB();
    const created = await Faq.create({
      question,
      answer,
      category: String(body?.category || "General"),
      displayOrder: Number(body?.displayOrder) || 10,
      isActive: true,
    });
    revalidateCacheTags([CACHE_TAGS.faqs]);
    await logAdminAction(auth.session, "create", "faq", created.question);
    return NextResponse.json({ faq: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create FAQ" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const id = String(body?.id ?? body?._id ?? "").trim();
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid FAQ id" }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (body?.question !== undefined) {
      const question = String(body.question).trim();
      if (!question) return NextResponse.json({ error: "Question cannot be empty" }, { status: 400 });
      updates.question = question;
    }
    if (body?.answer !== undefined) {
      const answer = String(body.answer).trim();
      if (!answer) return NextResponse.json({ error: "Answer cannot be empty" }, { status: 400 });
      updates.answer = answer;
    }
    if (body?.category !== undefined) updates.category = String(body.category).trim() || "General";
    if (body?.displayOrder !== undefined) updates.displayOrder = Math.round(Number(body.displayOrder) || 0);
    if (body?.isActive !== undefined) updates.isActive = Boolean(body.isActive);

    await connectDB();
    const updated = await Faq.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
    if (!updated) return NextResponse.json({ error: "FAQ not found" }, { status: 404 });

    revalidateCacheTags([CACHE_TAGS.faqs]);
    await logAdminAction(auth.session, "update", "faq", (updated as any)?.question || id);
    return NextResponse.json({ faq: updated });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to update FAQ" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid FAQ id" }, { status: 400 });
    await connectDB();
    const deleted = await Faq.findByIdAndDelete(id).lean();
    revalidateCacheTags([CACHE_TAGS.faqs]);
    await logAdminAction(auth.session, "delete", "faq", (deleted as any)?.question || id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
