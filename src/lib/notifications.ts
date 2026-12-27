export interface NotificationPayload {
  to: string;
  subject: string;
  html: string;
}

export function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Pluggable transactional email hook.
 * Set RESEND_API_KEY and EMAIL_FROM in .env to enable live delivery via Resend.
 * Safely logs & no-ops in local dev when no API key is configured.
 */
export async function sendEmailNotification(payload: NotificationPayload): Promise<{ sent: boolean; provider: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "NIMO-Travels <info@nimotravels.com>";

  if (!apiKey || !payload?.to) {
    console.log(`[Email Hook - dev noop] To: ${payload?.to} | Subject: ${payload?.subject}`);
    return { sent: false, provider: "noop" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      }),
    });
    return { sent: res.ok, provider: "resend" };
  } catch {
    return { sent: false, provider: "error" };
  }
}
