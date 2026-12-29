import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { resetAdvisorCache } from "@/lib/advisor";
import { CACHE_TAGS, revalidateCacheTags } from "@/lib/cache";
import {
  buildTestEmail,
  getEmailBrandContext,
} from "@/lib/emailTemplates";
import {
  getEmailConfig,
  maskSecret,
  normalizeGeminiModelId,
} from "@/lib/integrations";
import { sendEmailNotification, type EmailConfigOverride } from "@/lib/notifications";
import { isValidEmail } from "@/lib/validators";
import { Setting, User } from "@/models";

export async function GET(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const origin = configuredOrigin || new URL(req.url).origin;
  const callbackUrl = `${origin}/api/admin/instagram/oauth/callback`;

  try {
    await connectDB();
    const doc = await Setting.findOne({ key: "global" })
      .select(
        "siteUrl instagramHandle instagramTokenExpiresAt instagramConnectedAt emailProvider emailFrom smtpHost smtpPort smtpUser smtpSecure aiEnabled aiModel aiGreeting aiDailyLimit +instagramAppId +instagramAppSecret +instagramAccessToken +resendApiKey +smtpPass +geminiApiKey"
      )
      .lean();

    const dbIgId = String((doc as any)?.instagramAppId ?? "").trim();
    const dbIgSecret = String((doc as any)?.instagramAppSecret ?? "").trim();
    const dbIgToken = String((doc as any)?.instagramAccessToken ?? "").trim();
    const dbResend = String((doc as any)?.resendApiKey ?? "").trim();
    const dbSmtpPass = String((doc as any)?.smtpPass ?? "").trim();
    const dbGeminiKey = String((doc as any)?.geminiApiKey ?? "").trim();
    const envGeminiKey = String(
      process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? ""
    ).trim();
    const aiModel = normalizeGeminiModelId((doc as any)?.aiModel);

    const envIgConfigured = Boolean(
      process.env.INSTAGRAM_APP_ID?.trim() && process.env.INSTAGRAM_APP_SECRET?.trim()
    );
    const envResendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
    const envIgTokenConfigured = Boolean(process.env.INSTAGRAM_ACCESS_TOKEN?.trim());

    return NextResponse.json({
      callbackUrl,
      instagram: {
        appIdMasked: maskSecret(dbIgId || process.env.INSTAGRAM_APP_ID),
        hasAppSecret: Boolean(dbIgSecret || process.env.INSTAGRAM_APP_SECRET?.trim()),
        appConfigured: Boolean((dbIgId && dbIgSecret) || envIgConfigured),
        appSource: dbIgId && dbIgSecret ? "db" : envIgConfigured ? "env" : "none",
        connected: Boolean(dbIgToken || envIgTokenConfigured),
        oauthConnected: Boolean(dbIgToken),
        handle: String((doc as any)?.instagramHandle || "@ashish_sharma_lara"),
        expiresAt: (doc as any)?.instagramTokenExpiresAt || null,
      },
      email: {
        provider: String((doc as any)?.emailProvider || (envResendConfigured ? "resend" : "none")),
        from: String((doc as any)?.emailFrom || process.env.EMAIL_FROM || "NIMO-Travels <info@nimotravels.com>"),
        hasResendKey: Boolean(dbResend || envResendConfigured),
        resendKeyMasked: maskSecret(dbResend || process.env.RESEND_API_KEY),
        smtpHost: String((doc as any)?.smtpHost ?? ""),
        smtpPort: Number((doc as any)?.smtpPort) || 587,
        smtpUser: String((doc as any)?.smtpUser ?? ""),
        hasSmtpPass: Boolean(dbSmtpPass),
        smtpSecure: Boolean((doc as any)?.smtpSecure),
        configured: Boolean(
          ((doc as any)?.emailProvider === "resend" && (dbResend || envResendConfigured)) ||
            ((doc as any)?.emailProvider === "smtp" && (doc as any)?.smtpHost && (doc as any)?.smtpUser && dbSmtpPass) ||
            envResendConfigured
        ),
      },
      ai: {
        enabled: (doc as any)?.aiEnabled !== false,
        model: aiModel,
        hasKey: Boolean(dbGeminiKey || envGeminiKey),
        keyMasked: maskSecret(dbGeminiKey || envGeminiKey),
        source: dbGeminiKey ? "db" : envGeminiKey ? "env" : "none",
        greeting: String(
          (doc as any)?.aiGreeting ||
            "Hi! I'm NIMO AI Tour Advisor. Ask me about our packages, destinations, prices, FAQs, or custom trip quotes!"
        ),
        dailyLimit: Math.max(10, Math.min(10000, Math.round(Number((doc as any)?.aiDailyLimit) || 250))),
        configured: Boolean(dbGeminiKey || envGeminiKey),
      },
    });
  } catch (err) {
    console.error("Integrations GET error:", err);
    return NextResponse.json({ error: "Failed to load integration settings." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const update: Record<string, unknown> = {};
    const changedLabels: string[] = [];

    // Instagram App credentials (blank keeps existing stored secret)
    if (body?.instagramAppId !== undefined && String(body.instagramAppId).trim()) {
      update.instagramAppId = String(body.instagramAppId).trim();
      changedLabels.push("instagramAppId");
    }
    if (body?.instagramAppSecret !== undefined && String(body.instagramAppSecret).trim()) {
      update.instagramAppSecret = String(body.instagramAppSecret).trim();
      changedLabels.push("instagramAppSecret");
    }

    // Email / SMTP configuration
    if (body?.emailProvider !== undefined && ["resend", "smtp", "none"].includes(String(body.emailProvider))) {
      update.emailProvider = String(body.emailProvider);
      changedLabels.push("emailProvider");
    }
    if (body?.emailFrom !== undefined) {
      update.emailFrom = String(body.emailFrom).trim().slice(0, 160);
      changedLabels.push("emailFrom");
    }
    if (body?.resendApiKey !== undefined && String(body.resendApiKey).trim()) {
      update.resendApiKey = String(body.resendApiKey).trim();
      changedLabels.push("resendApiKey");
    }
    if (body?.smtpHost !== undefined) {
      update.smtpHost = String(body.smtpHost).trim().slice(0, 160);
      changedLabels.push("smtpHost");
    }
    if (body?.smtpPort !== undefined) {
      update.smtpPort = Math.max(1, Math.min(65535, Math.round(Number(body.smtpPort) || 587)));
      changedLabels.push("smtpPort");
    }
    if (body?.smtpUser !== undefined) {
      update.smtpUser = String(body.smtpUser).trim().slice(0, 160);
      changedLabels.push("smtpUser");
    }
    if (body?.smtpPass !== undefined && String(body.smtpPass).trim()) {
      update.smtpPass = String(body.smtpPass).trim();
      changedLabels.push("smtpPass");
    }
    if (typeof body?.smtpSecure === "boolean") {
      update.smtpSecure = body.smtpSecure;
      changedLabels.push("smtpSecure");
    }

    // NIMO AI Tour Advisor (Google Gemini)
    if (typeof body?.aiEnabled === "boolean") {
      update.aiEnabled = body.aiEnabled;
      changedLabels.push("aiEnabled");
    }
    if (body?.aiModel !== undefined) {
      const m = String(body.aiModel).trim().replace(/^models\//i, "");
      if (/^[a-zA-Z0-9._-]{3,100}$/.test(m)) {
        update.aiModel = m;
        changedLabels.push("aiModel");
      }
    }
    if (body?.geminiApiKey !== undefined && String(body.geminiApiKey).trim()) {
      update.geminiApiKey = String(body.geminiApiKey).trim();
      changedLabels.push("geminiApiKey");
    }
    if (body?.aiGreeting !== undefined) {
      update.aiGreeting = String(body.aiGreeting).trim().slice(0, 320);
      changedLabels.push("aiGreeting");
    }
    if (body?.aiDailyLimit !== undefined) {
      update.aiDailyLimit = Math.max(10, Math.min(10000, Math.round(Number(body.aiDailyLimit) || 250)));
      changedLabels.push("aiDailyLimit");
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: "No integration changes provided." }, { status: 400 });
    }

    await connectDB();
    await Setting.findOneAndUpdate(
      { key: "global" },
      { $set: update, $setOnInsert: { key: "global" } },
      { upsert: true }
    );

    revalidateCacheTags([CACHE_TAGS.settings, CACHE_TAGS.instagram]);
    resetAdvisorCache();
    await logAdminAction(auth.session, "update", "integrations", changedLabels.join(", "));
    return NextResponse.json({ ok: true, updated: changedLabels });
  } catch (err) {
    console.error("Integrations PATCH error:", err);
    return NextResponse.json({ error: "Failed to save integration settings." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const to = String(body?.to || auth.session.email || "").trim();
    if (!isValidEmail(to)) {
      return NextResponse.json({ error: "Enter a valid test recipient email." }, { status: 400 });
    }
    const override: EmailConfigOverride = {};
    if (body?.emailProvider !== undefined && ["resend", "smtp", "none"].includes(String(body.emailProvider))) {
      override.provider = String(body.emailProvider) as "resend" | "smtp" | "none";
    }
    if (body?.emailFrom !== undefined && String(body.emailFrom).trim()) {
      override.from = String(body.emailFrom).trim().slice(0, 160);
    }
    if (body?.resendApiKey !== undefined && String(body.resendApiKey).trim()) {
      override.resendApiKey = String(body.resendApiKey).trim();
    }
    if (body?.smtpHost !== undefined) {
      override.smtpHost = String(body.smtpHost).trim().slice(0, 160);
    }
    if (body?.smtpPort !== undefined && Number(body.smtpPort) > 0) {
      override.smtpPort = Math.max(1, Math.min(65535, Math.round(Number(body.smtpPort))));
    }
    if (body?.smtpUser !== undefined) {
      override.smtpUser = String(body.smtpUser).trim().slice(0, 160);
    }
    if (body?.smtpPass !== undefined && String(body.smtpPass).trim()) {
      override.smtpPass = String(body.smtpPass).trim();
    }
    if (typeof body?.smtpSecure === "boolean") {
      override.smtpSecure = body.smtpSecure;
    }

    await connectDB();
    const freshUser = await User.findOne({ email: auth.session.email }).select("name").lean().catch(() => null);
    const senderName = String((freshUser as any)?.name || auth.session.name || "Admin").trim();
    const brand = await getEmailBrandContext();
    const savedEmail = await getEmailConfig();
    const effectiveProvider = override.provider ?? savedEmail.provider;
    const providerLabel =
      effectiveProvider === "smtp"
        ? "Custom SMTP Server"
        : effectiveProvider === "resend"
        ? "Resend API"
        : "Configured Provider";
    const { subject, html } = buildTestEmail(brand, {
      senderName,
      recipientEmail: to,
      providerLabel,
      smtpHost:
        effectiveProvider === "smtp"
          ? override.smtpHost || savedEmail.smtpHost
          : undefined,
    });

    const result = await sendEmailNotification({ to, subject, html }, override);
    if (!result.sent) {
      return NextResponse.json(
        {
          error:
            result.error ||
            (override.provider === "smtp"
              ? "SMTP test failed. Check your host, port, username, and password."
              : "Email was not sent. Check your email provider settings and From address."),
          provider: result.provider,
        },
        { status: 400 }
      );
    }
    await logAdminAction(auth.session, "test-email", "integrations", to);
    return NextResponse.json({ ok: true, provider: result.provider });
  } catch {
    return NextResponse.json({ error: "Failed to send test email." }, { status: 500 });
  }
}
