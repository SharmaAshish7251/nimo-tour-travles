import nodemailer from "nodemailer";
import { getEmailConfig } from "@/lib/integrations";

export interface NotificationPayload {
  to: string;
  subject: string;
  html: string;
}

export interface EmailConfigOverride {
  provider?: "resend" | "smtp" | "none";
  from?: string;
  resendApiKey?: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpSecure?: boolean;
}

export function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSmtpError(err: unknown, host: string): string {
  const e = err as { code?: string; responseCode?: number; message?: string };
  const msg = String(e?.message ?? "").trim();
  const isGmail = host.toLowerCase().includes("gmail");

  if (e?.code === "EAUTH" || e?.responseCode === 535 || /invalid login|username and password/i.test(msg)) {
    return isGmail
      ? "Gmail authentication failed. Enable 2-Step Verification and use a 16-character Google App Password instead of your normal Gmail password."
      : "SMTP authentication failed. Double-check your SMTP username and password.";
  }
  if (e?.code === "ECONNECTION" || e?.code === "ETIMEDOUT" || e?.code === "ESOCKET" || e?.code === "ENOTFOUND") {
    return `Could not connect to SMTP server (${host}). Check the host, port, and SSL/TLS setting.`;
  }
  return msg || "SMTP delivery failed. Check your host, port, username, and password.";
}

/**
 * Pluggable transactional email hook.
 * Reads Resend / SMTP config from Platform Settings (MongoDB) first,
 * falling back to RESEND_API_KEY / EMAIL_FROM in .env.
 * Accepts optional overrideConfig so the admin panel can test unsaved form values.
 */
export async function sendEmailNotification(
  payload: NotificationPayload,
  overrideConfig?: EmailConfigOverride
): Promise<{ sent: boolean; provider: string; error?: string }> {
  const saved = await getEmailConfig();

  const provider = overrideConfig?.provider ?? saved.provider;
  const from = (overrideConfig?.from ?? "").trim() || saved.from;
  const resendApiKey = (overrideConfig?.resendApiKey ?? "").trim() || saved.resendApiKey;
  const smtpHost = (overrideConfig?.smtpHost ?? "").trim() || saved.smtpHost;
  const smtpPort = Math.max(1, Math.min(65535, Math.round(Number(overrideConfig?.smtpPort ?? saved.smtpPort) || 587)));
  const smtpUser = (overrideConfig?.smtpUser ?? "").trim() || saved.smtpUser;
  const smtpPass = (overrideConfig?.smtpPass ?? "").trim() || saved.smtpPass;
  const smtpSecure =
    typeof overrideConfig?.smtpSecure === "boolean" ? overrideConfig.smtpSecure : saved.smtpSecure;

  if (!payload?.to) {
    return { sent: false, provider: "noop", error: "Recipient email address is missing." };
  }

  if (provider === "none") {
    console.log(`[Email Hook - dev noop] To: ${payload.to} | Subject: ${payload.subject}`);
    return {
      sent: false,
      provider: "noop",
      error: "Email delivery is currently disabled. Select Resend API or Custom SMTP Server first.",
    };
  }

  if (provider === "smtp") {
    if (!smtpHost || !smtpUser || !smtpPass) {
      return {
        sent: false,
        provider: "smtp-incomplete",
        error: "Enter SMTP Host, SMTP Username, and SMTP Password (or App Password) before sending.",
      };
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure || smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });

      await transporter.sendMail({
        from: from || smtpUser,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      });

      return { sent: true, provider: "smtp" };
    } catch (err) {
      console.error("SMTP send error:", err);
      return {
        sent: false,
        provider: "smtp-error",
        error: formatSmtpError(err, smtpHost),
      };
    }
  }

  if (!resendApiKey) {
    console.log(`[Email Hook - dev noop] To: ${payload.to} | Subject: ${payload.subject}`);
    return {
      sent: false,
      provider: "resend-missing",
      error: "Resend API key is missing. Enter your Resend API key or switch to Custom SMTP Server.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      const msg = String(data?.message ?? data?.error ?? `Resend API error (${res.status})`).trim();
      return { sent: false, provider: "resend", error: msg };
    }

    return { sent: true, provider: "resend" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error while calling Resend API.";
    return { sent: false, provider: "error", error: msg };
  }
}
