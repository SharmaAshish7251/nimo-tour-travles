import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";
import { getInstagramAppConfig } from "@/lib/integrations";
import { Setting } from "@/models";

function getCallbackUrl(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const origin = configured || new URL(req.url).origin;
  return `${origin}/api/admin/instagram/oauth/callback`;
}

function redirectAdmin(origin: string, params: Record<string, string>) {
  const url = new URL("/admin", origin);
  url.searchParams.set("tab", "instagram");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = NextResponse.redirect(url);
  res.cookies.set("ig_oauth_state", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function GET(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const origin = url.origin;
  const errorParam = url.searchParams.get("error");
  if (errorParam) {
    return redirectAdmin(origin, { ig_error: "denied" });
  }

  const code = url.searchParams.get("code")?.trim();
  const state = url.searchParams.get("state")?.trim() || "";
  const cookieStore = await cookies();
  const expectedState = cookieStore.get("ig_oauth_state")?.value || "";

  if (
    !code ||
    !state ||
    !expectedState ||
    state.length !== expectedState.length ||
    !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expectedState))
  ) {
    return redirectAdmin(origin, { ig_error: "invalid_state" });
  }

  const { appId, appSecret } = await getInstagramAppConfig();
  if (!appId || !appSecret) {
    return redirectAdmin(origin, { ig_error: "missing_app_config" });
  }

  try {
    // 1. Exchange authorization code for short-lived token
    const form = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      grant_type: "authorization_code",
      redirect_uri: getCallbackUrl(req),
      code,
    });
    const tokenRes = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData?.access_token) {
      return redirectAdmin(origin, { ig_error: "token_exchange_failed" });
    }

    let finalToken = String(tokenData.access_token);
    let expiresInSec = 3600;
    const igUserId = String(tokenData.user_id || "");

    // 2. Upgrade short-lived token to 60-day long-lived token
    const longUrl = new URL("https://graph.instagram.com/access_token");
    longUrl.searchParams.set("grant_type", "ig_exchange_token");
    longUrl.searchParams.set("client_secret", appSecret);
    longUrl.searchParams.set("access_token", finalToken);
    const longRes = await fetch(longUrl.toString());
    const longData = await longRes.json().catch(() => ({}));
    if (longRes.ok && longData?.access_token) {
      finalToken = String(longData.access_token);
      expiresInSec = Number(longData.expires_in) || 60 * 60 * 24 * 60;
    }

    // 3. Fetch connected Instagram username
    let handle = "";
    try {
      const meRes = await fetch(
        `https://graph.instagram.com/me?fields=id,username&access_token=${encodeURIComponent(finalToken)}`
      );
      const meData = await meRes.json().catch(() => ({}));
      if (meRes.ok && meData?.username) {
        handle = `@${String(meData.username).replace(/^@/, "")}`;
      }
    } catch {
      // Optional enrichment
    }

    const updateFields: Record<string, unknown> = {
      instagramAccessToken: finalToken,
      instagramUserId: igUserId,
      instagramTokenExpiresAt: new Date(Date.now() + expiresInSec * 1000),
      instagramConnectedAt: new Date(),
    };
    if (handle) updateFields.instagramHandle = handle;

    await connectDB();
    await Setting.findOneAndUpdate(
      { key: "global" },
      { $set: updateFields, $setOnInsert: { key: "global" } },
      { upsert: true }
    );

    revalidateCacheTags([CACHE_TAGS.instagram, CACHE_TAGS.home, CACHE_TAGS.settings]);
    await logAdminAction(
      auth.session,
      "connect",
      "instagram",
      handle || igUserId || "Meta OAuth"
    );

    return redirectAdmin(origin, { ig_connected: "1" });
  } catch (err) {
    console.error("Instagram OAuth callback error:", err);
    return redirectAdmin(origin, { ig_error: "oauth_exception" });
  }
}
