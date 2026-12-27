import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { AuditLog } from "@/models/AuditLog";

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(50).lean();
    return NextResponse.json({ logs: Array.isArray(logs) ? logs : [] });
  } catch {
    return NextResponse.json({ logs: [] });
  }
}
