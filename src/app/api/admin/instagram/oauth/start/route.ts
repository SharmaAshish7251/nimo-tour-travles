import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireAdminSession } from "@/lib/adminAuth";
import { getInstagramAppConfig } from "@/lib/integrations";

function getCallbackUrl(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const origin = configured || new URL(req.url).origin;
  return `${origin}/api/admin/instagram/oauth/callback`;
}

export async function GET(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  const origin = new URL(req.url).origin;
  const { appId, appSecret } = await getInstagramAppConfig();

  if (!appId || !appSecret) {
    return NextResponse.redirect(
      new URL("/admin?tab=instagram&ig_error=missing_app_config", origin)
    );
  }

  const state = crypto.randomBytes(24).toString("hex");
  const redirectUri = getCallbackUrl(req);
  const authorizeUrl = new URL("https://www.instagram.com/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", appId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", "instagram_business_basic");
  authorizeUrl.searchParams.set("state", state);

  const res = NextResponse.redirect(authorizeUrl);
  res.cookies.set("ig_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
