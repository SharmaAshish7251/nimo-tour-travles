import { NextResponse } from "next/server";
import { getSession, type SessionUser } from "@/lib/auth";

export type AdminAuthResult =
  | { ok: true; session: SessionUser }
  | { ok: false; response: NextResponse };

export async function requireAdminSession(
  adminOnly = false
): Promise<AdminAuthResult> {
  const session = await getSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in as Admin." },
        { status: 401 }
      ),
    };
  }
  if (adminOnly && session.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin privileges required for this action." },
        { status: 403 }
      ),
    };
  }
  if (session.role !== "admin" && session.role !== "agent") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden — Admin or Travel Agent access required." },
        { status: 403 }
      ),
    };
  }
  return { ok: true, session };
}
