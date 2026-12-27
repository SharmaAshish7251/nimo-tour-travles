import { connectDB } from "@/lib/db";
import { AuditLog } from "@/models/AuditLog";
import type { SessionUser } from "@/lib/auth";

export async function logAdminAction(
  session: SessionUser,
  action: string,
  entityType: string,
  entityLabel: string
): Promise<void> {
  try {
    await connectDB();
    await AuditLog.create({
      actorName: session?.name || "Admin",
      actorEmail: session?.email || "",
      actorRole: session?.role || "admin",
      action,
      entityType,
      entityLabel: String(entityLabel || "").slice(0, 120),
    });
  } catch {
    // Never block primary admin workflow if audit logging fails
  }
}
