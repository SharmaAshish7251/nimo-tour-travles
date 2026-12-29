import { connectDB } from "@/lib/db";
import { Setting } from "@/models";

export function maskSecret(value: unknown): string {
  const s = String(value ?? "").trim();
  if (!s) return "";
  if (s.length <= 4) return "••••";
  return `••••${s.slice(-4)}`;
}

export async function getInstagramAppConfig(): Promise<{
  appId: string;
  appSecret: string;
  source: "db" | "env" | "none";
  hasDbToken: boolean;
}> {
  let dbAppId = "";
  let dbAppSecret = "";
  let hasDbToken = false;

  try {
    await connectDB();
    const doc = await Setting.findOne({ key: "global" })
      .select("+instagramAppId +instagramAppSecret +instagramAccessToken")
      .lean();
    dbAppId = String((doc as any)?.instagramAppId ?? "").trim();
    dbAppSecret = String((doc as any)?.instagramAppSecret ?? "").trim();
    hasDbToken = Boolean(String((doc as any)?.instagramAccessToken ?? "").trim());
  } catch {
    // Fall back to .env safely
  }

  if (dbAppId && dbAppSecret) {
    return { appId: dbAppId, appSecret: dbAppSecret, source: "db", hasDbToken };
  }

  const envId = String(process.env.INSTAGRAM_APP_ID ?? "").trim();
  const envSecret = String(process.env.INSTAGRAM_APP_SECRET ?? "").trim();
  if (envId && envSecret) {
    return { appId: envId, appSecret: envSecret, source: "env", hasDbToken };
  }

  return { appId: "", appSecret: "", source: "none", hasDbToken };
}

export async function getEmailConfig(): Promise<{
  provider: "resend" | "smtp" | "none";
  from: string;
  resendApiKey: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpSecure: boolean;
  configured: boolean;
}> {
  const envKey = String(process.env.RESEND_API_KEY ?? "").trim();
  const envFrom = String(process.env.EMAIL_FROM ?? "NIMO-Travels <info@nimotravels.com>").trim();

  try {
    await connectDB();
    const doc = await Setting.findOne({ key: "global" })
      .select("emailProvider emailFrom smtpHost smtpPort smtpUser smtpSecure +resendApiKey +smtpPass")
      .lean();

    const dbProvider = String((doc as any)?.emailProvider ?? "none");
    const dbFrom = String((doc as any)?.emailFrom ?? envFrom).trim() || envFrom;
    const dbResend = String((doc as any)?.resendApiKey ?? "").trim();
    const smtpHost = String((doc as any)?.smtpHost ?? "").trim();
    const smtpPort = Math.max(1, Math.min(65535, Number((doc as any)?.smtpPort) || 587));
    const smtpUser = String((doc as any)?.smtpUser ?? "").trim();
    const smtpPass = String((doc as any)?.smtpPass ?? "").trim();
    const smtpSecure = Boolean((doc as any)?.smtpSecure);

    if (dbProvider === "resend" && (dbResend || envKey)) {
      return {
        provider: "resend",
        from: dbFrom,
        resendApiKey: dbResend || envKey,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpPass,
        smtpSecure,
        configured: true,
      };
    }

    if (dbProvider === "smtp" && smtpHost && smtpUser && smtpPass) {
      return {
        provider: "smtp",
        from: dbFrom,
        resendApiKey: dbResend || envKey,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpPass,
        smtpSecure,
        configured: true,
      };
    }

    if (envKey) {
      return {
        provider: "resend",
        from: dbFrom,
        resendApiKey: envKey,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpPass,
        smtpSecure,
        configured: true,
      };
    }

    return {
      provider: dbProvider === "smtp" || dbProvider === "resend" ? dbProvider : "none",
      from: dbFrom,
      resendApiKey: "",
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPass,
      smtpSecure,
      configured: false,
    };
  } catch {
    return {
      provider: envKey ? "resend" : "none",
      from: envFrom,
      resendApiKey: envKey,
      smtpHost: "",
      smtpPort: 587,
      smtpUser: "",
      smtpPass: "",
      smtpSecure: false,
      configured: Boolean(envKey),
    };
  }
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

/**
 * Accepts any valid custom Gemini model ID (strips optional "models/" prefix).
 * Falls back to DEFAULT_GEMINI_MODEL only when blank or malformed.
 */
export function normalizeGeminiModelId(raw: unknown): string {
  const cleaned = String(raw ?? "")
    .trim()
    .replace(/^models\//i, "");
  if (/^[a-zA-Z0-9._-]{3,100}$/.test(cleaned)) {
    return cleaned;
  }
  return DEFAULT_GEMINI_MODEL;
}

export async function getGeminiConfig(): Promise<{
  enabled: boolean;
  apiKey: string;
  model: string;
  greeting: string;
  dailyLimit: number;
  source: "db" | "env" | "none";
  configured: boolean;
}> {
  const envKey = String(
    process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? ""
  ).trim();
  const defaultGreeting =
    "Hi! I'm NIMO AI Tour Advisor. Ask me about our packages, destinations, prices, FAQs, or custom trip quotes!";

  try {
    await connectDB();
    const doc = await Setting.findOne({ key: "global" })
      .select("aiEnabled aiModel aiGreeting aiDailyLimit +geminiApiKey")
      .lean();

    const enabled = (doc as any)?.aiEnabled !== false;
    const dbKey = String((doc as any)?.geminiApiKey ?? "").trim();
    const model = normalizeGeminiModelId((doc as any)?.aiModel);
    const greeting =
      String((doc as any)?.aiGreeting ?? "").trim() || defaultGreeting;
    const dailyLimit = Math.max(
      10,
      Math.min(10000, Math.round(Number((doc as any)?.aiDailyLimit) || 250))
    );

    if (dbKey) {
      return {
        enabled,
        apiKey: dbKey,
        model,
        greeting,
        dailyLimit,
        source: "db",
        configured: true,
      };
    }

    if (envKey) {
      return {
        enabled,
        apiKey: envKey,
        model,
        greeting,
        dailyLimit,
        source: "env",
        configured: true,
      };
    }

    return {
      enabled,
      apiKey: "",
      model,
      greeting,
      dailyLimit,
      source: "none",
      configured: false,
    };
  } catch {
    return {
      enabled: true,
      apiKey: envKey,
      model: DEFAULT_GEMINI_MODEL,
      greeting: defaultGreeting,
      dailyLimit: 250,
      source: envKey ? "env" : "none",
      configured: Boolean(envKey),
    };
  }
}
