import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { isValidObjectId } from "@/lib/validators";
import { AiConversation } from "@/models";

export async function GET(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const url = new URL(req.url);
    const status = String(url.searchParams.get("status") ?? "all");
    const q = String(url.searchParams.get("q") ?? "").trim();

    const filter: Record<string, unknown> = {};
    if (status === "in-scope" || status === "not-found" || status === "denied") {
      filter.lastStatus = status;
    }
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { userName: rx },
        { userEmail: rx },
        { lastMessage: rx },
        { requestedDestination: rx },
        { "messages.content": rx },
      ];
    }

    const [conversations, summaryAgg] = await Promise.all([
      AiConversation.find(filter)
        .sort({ updatedAt: -1 })
        .limit(200)
        .lean(),
      AiConversation.aggregate([
        {
          $group: {
            _id: null,
            totalChats: { $sum: 1 },
            totalMessages: { $sum: { $ifNull: ["$messageCount", 0] } },
            deniedCount: {
              $sum: { $cond: [{ $eq: ["$lastStatus", "denied"] }, 1, 0] },
            },
            missingDestCount: {
              $sum: { $cond: [{ $eq: ["$lastStatus", "not-found"] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const agg = summaryAgg?.[0] ?? {};
    return NextResponse.json({
      stats: {
        totalChats: Number(agg.totalChats) || 0,
        totalMessages: Number(agg.totalMessages) || 0,
        deniedCount: Number(agg.deniedCount) || 0,
        missingDestCount: Number(agg.missingDestCount) || 0,
      },
      conversations: Array.isArray(conversations) ? conversations : [],
    });
  } catch (err) {
    console.error("Advisor logs GET error:", err);
    return NextResponse.json(
      { error: "Failed to load AI conversations." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const url = new URL(req.url);
    const id = String(url.searchParams.get("id") ?? "");
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
    }
    await connectDB();
    const deleted = await AiConversation.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }
    await logAdminAction(
      auth.session,
      "delete",
      "ai-conversation",
      (deleted as any)?.sessionId || id
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Advisor logs DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete conversation." },
      { status: 500 }
    );
  }
}
