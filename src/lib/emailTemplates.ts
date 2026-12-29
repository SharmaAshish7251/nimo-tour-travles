import { connectDB } from "@/lib/db";
import { escapeHtml } from "@/lib/notifications";
import { Setting } from "@/models";

export interface EmailBrandContext {
  brandName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  address: string;
  siteUrl: string;
}

export interface EmailDetailRow {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface EmailLayoutOptions {
  preheader: string;
  badgeText?: string;
  badgeTone?: "orange" | "green" | "blue" | "slate" | "red";
  eyebrow?: string;
  heading: string;
  greeting?: string;
  paragraphs?: string[];
  callout?: {
    title?: string;
    body: string;
    attribution?: string;
  };
  detailsTitle?: string;
  details?: EmailDetailRow[];
  cta?: {
    label: string;
    url: string;
  };
  footerNote?: string;
  brand: EmailBrandContext;
}

const DEFAULT_BRAND: EmailBrandContext = {
  brandName: "NIMO-Travels",
  tagline: "Curated International Holidays & Bespoke Experiences",
  contactEmail: "info@nimotravels.com",
  contactPhone: "",
  whatsappNumber: "",
  address: "",
  siteUrl: "http://localhost:3000",
};

const BADGE_STYLES: Record<NonNullable<EmailLayoutOptions["badgeTone"]>, { bg: string; fg: string; border: string }> = {
  orange: { bg: "#fff2ea", fg: "#d4551d", border: "#ffd6bf" },
  green: { bg: "#ecfdf5", fg: "#047857", border: "#a7f3d0" },
  blue: { bg: "#eff6ff", fg: "#1d4ed8", border: "#bfdbfe" },
  slate: { bg: "#f1f5f9", fg: "#334155", border: "#cbd5e1" },
  red: { bg: "#fef2f2", fg: "#b91c1c", border: "#fecaca" },
};

function sanitizeHttpUrl(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  return "";
}

function renderBrandWordmark(brandName: string): string {
  const safeName = String(brandName ?? "").trim() || "NIMO-Travels";
  const dashIdx = safeName.indexOf("-");
  if (dashIdx > 0 && dashIdx < safeName.length - 1) {
    const left = escapeHtml(safeName.slice(0, dashIdx));
    const right = escapeHtml(safeName.slice(dashIdx));
    return `<span style="color:#ffffff;">${left}</span><span style="color:#eb662b;">${right}</span>`;
  }
  return `<span style="color:#ffffff;">${escapeHtml(safeName)}</span>`;
}

function statusBadgeTone(status: string): NonNullable<EmailLayoutOptions["badgeTone"]> {
  const s = String(status ?? "").toLowerCase();
  if (/(confirm|complet|approv|convert|paid|active|deliver)/.test(s)) return "green";
  if (/(cancel|reject|declin|fail|unpaid)/.test(s)) return "red";
  if (/(upcoming|quoted|review|contact|progress)/.test(s)) return "blue";
  if (/(pending|new|draft|hold)/.test(s)) return "orange";
  return "slate";
}

function formatStatusLabel(status: string): string {
  return String(status ?? "")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Fetches dynamic brand/contact metadata from MongoDB Settings for email footers.
 * Always falls back safely so email delivery never crashes if Settings is missing.
 */
export async function getEmailBrandContext(): Promise<EmailBrandContext> {
  const envUrl = String(process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  try {
    await connectDB();
    const doc = await Setting.findOne({ key: "global" })
      .select("brandName tagline contactEmail contactPhone whatsappNumber address siteUrl")
      .lean();
    const rawSite = String((doc as any)?.siteUrl ?? envUrl).trim().replace(/\/+$/, "");
    return {
      brandName: String((doc as any)?.brandName ?? "").trim() || DEFAULT_BRAND.brandName,
      tagline: String((doc as any)?.tagline ?? "").trim() || DEFAULT_BRAND.tagline,
      contactEmail: String((doc as any)?.contactEmail ?? "").trim() || DEFAULT_BRAND.contactEmail,
      contactPhone: String((doc as any)?.contactPhone ?? "").trim(),
      whatsappNumber: String((doc as any)?.whatsappNumber ?? "").trim(),
      address: String((doc as any)?.address ?? "").trim(),
      siteUrl: sanitizeHttpUrl(rawSite) || envUrl || DEFAULT_BRAND.siteUrl,
    };
  } catch {
    return {
      ...DEFAULT_BRAND,
      siteUrl: sanitizeHttpUrl(envUrl) || DEFAULT_BRAND.siteUrl,
    };
  }
}

/**
 * Bulletproof table-based responsive HTML email layout (Gmail / Outlook / Apple Mail safe).
 * No external fonts or inline SVGs so it renders crisply even with images blocked.
 */
export function renderEmailLayout(opts: EmailLayoutOptions): string {
  const brand = opts.brand ?? DEFAULT_BRAND;
  const tone = opts.badgeTone ?? "orange";
  const badgeStyle = BADGE_STYLES[tone];
  const year = new Date().getFullYear();
  const safeSiteUrl = sanitizeHttpUrl(brand.siteUrl);
  const safeCtaUrl = opts.cta ? sanitizeHttpUrl(opts.cta.url) : "";
  const waDigits = brand.whatsappNumber.replace(/[^\d]/g, "");

  const preheaderHtml = escapeHtml(opts.preheader);

  const badgeHtml = opts.badgeText
    ? `<span style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:${badgeStyle.bg};color:${badgeStyle.fg};border:1px solid ${badgeStyle.border};font-size:11px;font-weight:700;letter-spacing:0.4px;text-transform:uppercase;line-height:1.2;">${escapeHtml(opts.badgeText)}</span>`
    : "";

  const eyebrowHtml = opts.eyebrow
    ? `<p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:#eb662b;">${escapeHtml(opts.eyebrow)}</p>`
    : "";

  const greetingHtml = opts.greeting
    ? `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#0b1026;font-weight:600;">${escapeHtml(opts.greeting)}</p>`
    : "";

  const paragraphsHtml = (Array.isArray(opts.paragraphs) ? opts.paragraphs : [])
    .filter((p) => String(p ?? "").trim().length > 0)
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.65;color:#3d465c;">${escapeHtml(p)}</p>`
    )
    .join("");

  const calloutHtml = opts.callout?.body
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;">
        <tr>
          <td style="background-color:#fff8f4;border-left:4px solid #eb662b;border-radius:0 12px 12px 0;padding:16px 18px;">
            ${
              opts.callout.title
                ? `<p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#d4551d;">${escapeHtml(opts.callout.title)}</p>`
                : ""
            }
            <p style="margin:0;font-size:14px;line-height:1.65;color:#1e2638;white-space:pre-line;">${escapeHtml(opts.callout.body)}</p>
            ${
              opts.callout.attribution
                ? `<p style="margin:10px 0 0 0;font-size:12px;font-weight:600;color:#64708a;">— ${escapeHtml(opts.callout.attribution)}</p>`
                : ""
            }
          </td>
        </tr>
      </table>`
    : "";

  const detailsList = Array.isArray(opts.details)
    ? opts.details.filter((row) => String(row?.value ?? "").trim().length > 0)
    : [];

  const detailsHtml =
    detailsList.length > 0
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;background-color:#f7f8fc;border:1px solid #e7eaf3;border-radius:12px;border-collapse:separate;">
          ${
            opts.detailsTitle
              ? `<tr>
                  <td colspan="2" style="padding:12px 18px 8px 18px;border-bottom:1px solid #e7eaf3;font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#64708a;">
                    ${escapeHtml(opts.detailsTitle)}
                  </td>
                </tr>`
              : ""
          }
          ${detailsList
            .map((row, idx) => {
              const borderTop = idx === 0 ? "none" : "1px solid #eceff7";
              const valueColor = row.highlight ? "#eb662b" : "#0b1026";
              return `<tr>
                <td style="padding:11px 18px;border-top:${borderTop};font-size:13px;color:#64708a;width:38%;vertical-align:top;">${escapeHtml(row.label)}</td>
                <td style="padding:11px 18px;border-top:${borderTop};font-size:13px;font-weight:700;color:${valueColor};vertical-align:top;text-align:right;word-break:break-word;">${escapeHtml(row.value)}</td>
              </tr>`;
            })
            .join("")}
        </table>`
      : "";

  const ctaHtml =
    opts.cta && safeCtaUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px 0;">
          <tr>
            <td align="center" style="border-radius:999px;background-color:#eb662b;">
              <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;letter-spacing:0.2px;">
                ${escapeHtml(opts.cta.label)}
              </a>
            </td>
          </tr>
        </table>`
      : "";

  const footerNoteHtml = opts.footerNote
    ? `<p style="margin:18px 0 0 0;font-size:12px;line-height:1.6;color:#7a8499;">${escapeHtml(opts.footerNote)}</p>`
    : "";

  const footerContactLines: string[] = [];
  if (brand.contactEmail) {
    footerContactLines.push(
      `<div style="margin:0 0 4px 0;font-size:12px;line-height:1.5;color:#4e5972;">
        <span style="color:#8c96ab;font-weight:600;margin-right:6px;">Email</span>
        <a href="mailto:${escapeHtml(brand.contactEmail)}" style="color:#0b1026;text-decoration:none;font-weight:600;">${escapeHtml(brand.contactEmail)}</a>
      </div>`
    );
  }
  if (brand.contactPhone) {
    const telHref = brand.contactPhone.replace(/[^\d+]/g, "");
    footerContactLines.push(
      `<div style="margin:0 0 4px 0;font-size:12px;line-height:1.5;color:#4e5972;">
        <span style="color:#8c96ab;font-weight:600;margin-right:6px;">Phone</span>
        <a href="tel:${escapeHtml(telHref)}" style="color:#0b1026;text-decoration:none;font-weight:600;">${escapeHtml(brand.contactPhone)}</a>
      </div>`
    );
  }
  if (waDigits.length >= 8) {
    footerContactLines.push(
      `<div style="margin:6px 0 0 0;">
        <a href="https://wa.me/${escapeHtml(waDigits)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#fff2ea;border:1px solid #ffd6bf;color:#d4551d;text-decoration:none;font-size:11px;font-weight:700;">Chat on WhatsApp</a>
      </div>`
    );
  }

  const footerBrandWordmark = (() => {
    const safeName = String(brand.brandName ?? "").trim() || "NIMO-Travels";
    const dashIdx = safeName.indexOf("-");
    if (dashIdx > 0 && dashIdx < safeName.length - 1) {
      return `<span style="color:#0b1026;">${escapeHtml(safeName.slice(0, dashIdx))}</span><span style="color:#eb662b;">${escapeHtml(safeName.slice(dashIdx))}</span>`;
    }
    return `<span style="color:#0b1026;">${escapeHtml(safeName)}</span>`;
  })();

  const footerLinks: string[] = [];
  if (safeSiteUrl) {
    footerLinks.push(
      `<a href="${escapeHtml(safeSiteUrl)}" target="_blank" rel="noopener noreferrer" style="color:#4e5972;text-decoration:none;font-weight:600;">Visit Website</a>`
    );
    footerLinks.push(
      `<a href="${escapeHtml(safeSiteUrl)}/contact" target="_blank" rel="noopener noreferrer" style="color:#4e5972;text-decoration:none;font-weight:600;">Contact Us</a>`
    );
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${escapeHtml(opts.heading)}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; }
      .email-pad { padding: 24px 20px !important; }
      .header-pad { padding: 20px !important; }
      .footer-pad { padding: 22px 20px !important; }
      .footer-col { display: block !important; width: 100% !important; text-align: left !important; padding: 0 0 14px 0 !important; }
      .footer-col-last { display: block !important; width: 100% !important; text-align: left !important; padding: 0 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <!-- Hidden preheader text -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    ${preheaderHtml}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e6e9f2;">
          <!-- Top Brand Accent Bar -->
          <tr>
            <td style="height:4px;background-color:#eb662b;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Dark Navy Header -->
          <tr>
            <td class="header-pad" style="background-color:#0b1026;padding:24px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <div style="font-size:22px;font-weight:800;letter-spacing:-0.4px;line-height:1.15;">
                      ${renderBrandWordmark(brand.brandName)}
                    </div>
                    <div style="margin-top:4px;font-size:11px;color:#9aa4be;letter-spacing:0.2px;">
                      ${escapeHtml(brand.tagline)}
                    </div>
                  </td>
                  ${
                    badgeHtml
                      ? `<td align="right" style="vertical-align:middle;padding-left:12px;">${badgeHtml}</td>`
                      : ""
                  }
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td class="email-pad" style="padding:32px 32px 28px 32px;">
              ${eyebrowHtml}
              <h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.3;font-weight:800;color:#0b1026;letter-spacing:-0.3px;">
                ${escapeHtml(opts.heading)}
              </h1>
              ${greetingHtml}
              ${paragraphsHtml}
              ${calloutHtml}
              ${detailsHtml}
              ${ctaHtml}
              ${footerNoteHtml}
            </td>
          </tr>

          <!-- Branded Footer inside card -->
          <tr>
            <td class="footer-pad" style="background-color:#f8f9fc;border-top:1px solid #eaedf5;padding:24px 32px 20px 32px;">
              <!-- Row 1: Brand + Support Contacts -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="footer-col" width="52%" style="vertical-align:top;padding-right:16px;">
                    <div style="font-size:15px;font-weight:800;letter-spacing:-0.3px;line-height:1.2;margin-bottom:5px;">
                      ${footerBrandWordmark}
                    </div>
                    <p style="margin:0 0 6px 0;font-size:11px;line-height:1.5;color:#64708a;">
                      ${escapeHtml(brand.tagline)}
                    </p>
                    ${
                      brand.address
                        ? `<p style="margin:0;font-size:11px;line-height:1.5;color:#8c96ab;">${escapeHtml(brand.address)}</p>`
                        : ""
                    }
                  </td>
                  <td class="footer-col-last" width="48%" align="right" style="vertical-align:top;text-align:right;">
                    <p style="margin:0 0 6px 0;font-size:10px;font-weight:700;letter-spacing:0.9px;text-transform:uppercase;color:#8c96ab;">
                      Need Help?
                    </p>
                    ${footerContactLines.join("")}
                  </td>
                </tr>
              </table>

              <!-- Hairline Divider -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 14px 0;">
                <tr>
                  <td style="height:1px;background-color:#e4e8f2;font-size:0;line-height:0;">&nbsp;</td>
                </tr>
              </table>

              <!-- Row 2: Copyright + Links -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="footer-col" style="vertical-align:middle;font-size:11px;line-height:1.5;color:#8c96ab;">
                    &copy; ${year} ${escapeHtml(brand.brandName)}. All rights reserved.
                  </td>
                  ${
                    footerLinks.length > 0
                      ? `<td class="footer-col-last" align="right" style="vertical-align:middle;text-align:right;font-size:11px;line-height:1.5;color:#8c96ab;">
                          ${footerLinks.join(" &nbsp;&middot;&nbsp; ")}
                        </td>`
                      : ""
                  }
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- Quiet bottom caption -->
        <table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
          <tr>
            <td align="center" style="padding:14px 16px 0 16px;font-size:11px;color:#8c96ab;line-height:1.5;">
              This is an automated message from ${escapeHtml(brand.brandName)}. Please do not share sensitive credentials over email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildTestEmail(
  brand: EmailBrandContext,
  params: {
    senderName: string;
    recipientEmail: string;
    providerLabel: string;
    smtpHost?: string;
  }
): { subject: string; html: string } {
  const sentAt = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const details: EmailDetailRow[] = [
    { label: "Status", value: "Connected & Delivering", highlight: true },
    { label: "Provider", value: params.providerLabel },
  ];
  if (params.smtpHost) {
    details.push({ label: "SMTP Server", value: params.smtpHost });
  }
  details.push(
    { label: "Sent By", value: params.senderName || "Administrator" },
    { label: "Recipient", value: params.recipientEmail },
    { label: "Timestamp", value: `${sentAt} IST` }
  );

  return {
    subject: `${brand.brandName} — Email Integration Verified`,
    html: renderEmailLayout({
      brand,
      preheader: `Great news! Outgoing emails from ${brand.brandName} are now connected and delivering cleanly.`,
      badgeText: "Verified",
      badgeTone: "green",
      eyebrow: "Integration Health Check",
      heading: "Your email delivery is live!",
      greeting: `Hi ${params.senderName || "Admin"},`,
      paragraphs: [
        `This test email confirms that ${brand.brandName} can successfully deliver transactional notifications using your configured email provider.`,
        "Enquiry replies, booking status updates, and trip confirmation emails will now be sent automatically using this branded template.",
      ],
      detailsTitle: "Delivery Summary",
      details,
      cta: {
        label: "Open Platform Settings",
        url: `${brand.siteUrl.replace(/\/+$/, "")}/admin?tab=settings&settings=integrations`,
      },
      footerNote:
        "If you were testing unsaved changes, remember to click Save Integrations in your dashboard so these settings persist.",
    }),
  };
}

export function buildEnquiryReplyEmail(
  brand: EmailBrandContext,
  params: {
    customerName: string;
    referenceCode: string;
    tripTitle: string;
    message: string;
    agentName: string;
    kind: "enquiry" | "booking";
  }
): { subject: string; html: string } {
  const isBooking = params.kind === "booking";
  const subject = isBooking
    ? `Update on your booking ${params.referenceCode} — ${brand.brandName}`
    : `Reply to your enquiry ${params.referenceCode} — ${brand.brandName}`;

  return {
    subject,
    html: renderEmailLayout({
      brand,
      preheader: `${params.agentName} sent you a message about ${params.tripTitle || params.referenceCode}.`,
      badgeText: isBooking ? "Booking Update" : "New Reply",
      badgeTone: "orange",
      eyebrow: isBooking ? "Concierge Message" : "Trip Enquiry Reply",
      heading: isBooking ? "You have a new booking update" : "Our travel expert replied to you",
      greeting: `Hi ${params.customerName || "Traveler"},`,
      paragraphs: [
        isBooking
          ? `Here is the latest update from our team regarding your upcoming journey:`
          : `Thank you for planning with ${brand.brandName}! Here is our reply to your enquiry:`,
      ],
      callout: {
        title: `Message from ${params.agentName || brand.brandName}`,
        body: params.message,
        attribution: `${params.agentName || "Travel Specialist"}, ${brand.brandName}`,
      },
      detailsTitle: isBooking ? "Booking Reference" : "Enquiry Reference",
      details: [
        { label: "Reference ID", value: params.referenceCode, highlight: true },
        { label: "Trip / Package", value: params.tripTitle || "Custom Holiday" },
      ],
      cta: {
        label: isBooking ? "View My Bookings" : "Explore Your Trip",
        url: `${brand.siteUrl.replace(/\/+$/, "")}/account/${isBooking ? "bookings" : "enquiries"}`,
      },
      footerNote: "Simply reply to this email or contact our team on WhatsApp if you have any questions.",
    }),
  };
}

export function buildStatusUpdateEmail(
  brand: EmailBrandContext,
  params: {
    customerName: string;
    kind: "enquiry" | "booking";
    referenceCode: string;
    tripTitle: string;
    status: string;
    routeSummary?: string;
    startDate?: string;
  }
): { subject: string; html: string } {
  const isBooking = params.kind === "booking";
  const label = formatStatusLabel(params.status);
  const subject = `${isBooking ? "Booking" : "Enquiry"} ${params.referenceCode} is now ${label}`;

  const details: EmailDetailRow[] = [
    { label: "Reference ID", value: params.referenceCode, highlight: true },
    { label: "Trip / Package", value: params.tripTitle || "Custom Holiday" },
    { label: "Current Status", value: label },
  ];
  if (params.routeSummary) details.push({ label: "Route", value: params.routeSummary });
  if (params.startDate) details.push({ label: "Departure Date", value: params.startDate });

  return {
    subject,
    html: renderEmailLayout({
      brand,
      preheader: `Your ${params.kind} ${params.referenceCode} has been updated to ${label}.`,
      badgeText: label,
      badgeTone: statusBadgeTone(params.status),
      eyebrow: isBooking ? "Booking Status" : "Enquiry Status",
      heading: `Your ${params.kind} status has been updated`,
      greeting: `Hi ${params.customerName || "Traveler"},`,
      paragraphs: [
        `We wanted to let you know that the status of your ${params.kind} for ${params.tripTitle || params.referenceCode} has been updated to ${label}.`,
      ],
      detailsTitle: isBooking ? "Booking Summary" : "Enquiry Summary",
      details,
      cta: {
        label: isBooking ? "Manage My Booking" : "Track My Enquiry",
        url: `${brand.siteUrl.replace(/\/+$/, "")}/account/${isBooking ? "bookings" : "enquiries"}`,
      },
      footerNote: "Questions about your itinerary or schedule? Our travel desk is happy to assist you.",
    }),
  };
}

export function buildBookingConfirmedEmail(
  brand: EmailBrandContext,
  params: {
    customerName: string;
    enquiryRef: string;
    bookingRef: string;
    tripTitle: string;
    routeSummary?: string;
    startDate?: string;
    endDate?: string;
    nights?: number;
    days?: number;
  }
): { subject: string; html: string } {
  const duration =
    params.nights && params.days ? `${params.nights} Nights / ${params.days} Days` : "";
  const dates =
    params.startDate && params.endDate
      ? `${params.startDate} to ${params.endDate}`
      : params.startDate || "";

  const details: EmailDetailRow[] = [
    { label: "Booking Reference", value: params.bookingRef, highlight: true },
    { label: "Previous Enquiry", value: params.enquiryRef },
    { label: "Package / Trip", value: params.tripTitle || "Custom Holiday" },
  ];
  if (params.routeSummary) details.push({ label: "Route", value: params.routeSummary });
  if (duration) details.push({ label: "Duration", value: duration });
  if (dates) details.push({ label: "Travel Dates", value: dates });

  return {
    subject: `Your trip is confirmed! Ref: ${params.bookingRef} — ${brand.brandName}`,
    html: renderEmailLayout({
      brand,
      preheader: `Exciting news! Your booking ${params.bookingRef} for ${params.tripTitle} is officially confirmed.`,
      badgeText: "Confirmed",
      badgeTone: "green",
      eyebrow: "Booking Confirmation",
      heading: "Your adventure is officially confirmed!",
      greeting: `Hi ${params.customerName || "Traveler"},`,
      paragraphs: [
        `Great news — your enquiry (${params.enquiryRef}) has been converted into a confirmed booking with ${brand.brandName}. Our concierge team is preparing your itinerary and travel documents.`,
      ],
      detailsTitle: "Trip Snapshot",
      details,
      cta: {
        label: "View Trip & Documents",
        url: `${brand.siteUrl.replace(/\/+$/, "")}/account/bookings`,
      },
      footerNote: "Keep your Booking Reference handy for any future updates, flight details, or support requests.",
    }),
  };
}

export function buildNewBookingEmail(
  brand: EmailBrandContext,
  params: {
    audience: "customer" | "admin";
    bookingRef: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    tripTitle: string;
    routeSummary?: string;
    startDate?: string;
    endDate?: string;
    nights?: number;
    days?: number;
    adults?: number;
    children?: number;
    totalPriceText?: string;
    message?: string;
  }
): { subject: string; html: string } {
  const isAdmin = params.audience === "admin";
  const duration =
    params.nights && params.days ? `${params.nights} Nights / ${params.days} Days` : "";
  const dates =
    params.startDate && params.endDate
      ? `${params.startDate} to ${params.endDate}`
      : params.startDate || "";
  const travelers = `${Number(params.adults) || 2} Adult(s)${
    Number(params.children) > 0 ? `, ${Number(params.children)} Child(ren)` : ""
  }`;

  const details: EmailDetailRow[] = [
    { label: "Booking Reference", value: params.bookingRef, highlight: true },
    { label: "Package / Trip", value: params.tripTitle || "Holiday Booking" },
  ];
  if (params.routeSummary) details.push({ label: "Route", value: params.routeSummary });
  if (duration) details.push({ label: "Duration", value: duration });
  if (dates) details.push({ label: "Travel Dates", value: dates });
  details.push({ label: "Travelers", value: travelers });
  if (params.totalPriceText) {
    details.push({ label: "Estimated Total", value: params.totalPriceText, highlight: true });
  }
  details.push({ label: "Payment Status", value: "Pending Verification" });

  if (isAdmin) {
    details.push(
      { label: "Customer Name", value: params.customerName },
      { label: "Customer Email", value: params.customerEmail },
      { label: "Customer Phone", value: params.customerPhone || "Not provided" }
    );
  }

  return {
    subject: isAdmin
      ? `New Booking Received: ${params.bookingRef} — ${params.tripTitle}`
      : `Booking Received! Ref: ${params.bookingRef} — ${brand.brandName}`,
    html: renderEmailLayout({
      brand,
      preheader: isAdmin
        ? `${params.customerName} booked ${params.tripTitle} (${params.bookingRef}).`
        : `Thank you ${params.customerName}! Your booking request ${params.bookingRef} for ${params.tripTitle} is received.`,
      badgeText: isAdmin ? "New Booking" : "Received",
      badgeTone: isAdmin ? "blue" : "green",
      eyebrow: isAdmin ? "New Direct Booking" : "Booking Confirmation",
      heading: isAdmin
        ? `New booking from ${params.customerName}`
        : "Your trip booking is received!",
      greeting: isAdmin ? "Hello Team," : `Hi ${params.customerName || "Traveler"},`,
      paragraphs: isAdmin
        ? [
            `A new package booking (${params.bookingRef}) was just submitted on the storefront. Please follow up with the customer to confirm availability and payment.`,
          ]
        : [
            `Thank you for booking with ${brand.brandName}! We received your reservation for ${params.tripTitle} and logged it under reference ${params.bookingRef}.`,
            "Our travel concierge will verify availability and reach out shortly with payment instructions and your finalized itinerary.",
          ],
      callout: params.message
        ? {
            title: isAdmin ? "Customer Message / Special Requests" : "Your Message / Special Requests",
            body: params.message,
          }
        : undefined,
      detailsTitle: "Booking Summary",
      details,
      cta: isAdmin
        ? {
            label: "Open in Admin Panel",
            url: `${brand.siteUrl.replace(/\/+$/, "")}/admin?tab=bookings`,
          }
        : {
            label: "View My Bookings",
            url: `${brand.siteUrl.replace(/\/+$/, "")}/account/bookings`,
          },
      footerNote: isAdmin
        ? "Contact the customer promptly to lock in hotel & flight inventory."
        : "Keep your Booking Reference handy. Reply to this email or contact us on WhatsApp for any changes.",
    }),
  };
}

export function buildCustomQuoteEmail(
  brand: EmailBrandContext,
  params: {
    audience: "customer" | "admin";
    referenceCode: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    destination: string;
    travelDates: string;
    nights?: number;
    adults?: number;
    children?: number;
    budgetText?: string;
    notes?: string;
    packageTitle?: string;
  }
): { subject: string; html: string } {
  const isAdmin = params.audience === "admin";
  const travelers = `${Number(params.adults) || 2} Adult(s)${
    Number(params.children) > 0 ? `, ${Number(params.children)} Child(ren)` : ""
  }`;

  const details: EmailDetailRow[] = [
    { label: "Reference ID", value: params.referenceCode, highlight: true },
    { label: "Destination", value: params.destination || "Custom Holiday" },
  ];
  if (params.packageTitle) details.push({ label: "Package Interest", value: params.packageTitle });
  if (params.travelDates) details.push({ label: "Preferred Dates", value: params.travelDates });
  if (params.nights && params.nights > 0) {
    details.push({ label: "Duration", value: `${params.nights} Nights / ${params.nights + 1} Days` });
  }
  details.push({ label: "Travelers", value: travelers });
  if (params.budgetText) details.push({ label: "Target Budget", value: params.budgetText });
  if (isAdmin) {
    details.push(
      { label: "Customer Name", value: params.customerName },
      { label: "Customer Email", value: params.customerEmail },
      { label: "Customer Phone", value: params.customerPhone || "Not provided" }
    );
  }

  return {
    subject: isAdmin
      ? `New AI Advisor Custom Quote: ${params.referenceCode} — ${params.destination}`
      : `We received your custom trip request (${params.referenceCode}) — ${brand.brandName}`,
    html: renderEmailLayout({
      brand,
      preheader: isAdmin
        ? `${params.customerName} requested a custom quote for ${params.destination} via NIMO AI Tour Advisor.`
        : `Thank you ${params.customerName}! Here is a summary of your custom trip request ${params.referenceCode}.`,
      badgeText: isAdmin ? "New AI Lead" : "Request Received",
      badgeTone: isAdmin ? "blue" : "orange",
      eyebrow: isAdmin ? "NIMO AI Tour Advisor Lead" : "Custom Trip Enquiry",
      heading: isAdmin
        ? `New custom quote request from ${params.customerName}`
        : "Your custom trip request is in!",
      greeting: isAdmin ? "Hello Team," : `Hi ${params.customerName || "Traveler"},`,
      paragraphs: isAdmin
        ? [
            `A visitor submitted a custom trip request through NIMO AI Tour Advisor. It has been logged in Admin → Enquiries for immediate follow-up.`,
          ]
        : [
            `Thank you for planning with ${brand.brandName}! We received your custom trip request for ${params.destination || "your upcoming holiday"} and logged it with our travel specialists.`,
            "Below is a complete summary of the details you shared:",
          ],
      callout: params.notes
        ? {
            title: isAdmin ? "Customer Notes & Preferences" : "Your Notes & Preferences",
            body: params.notes,
          }
        : undefined,
      detailsTitle: "Submitted Trip Details",
      details,
      cta: isAdmin
        ? {
            label: "Open in Admin Panel",
            url: `${brand.siteUrl.replace(/\/+$/, "")}/admin?tab=enquiries`,
          }
        : {
            label: "Track My Enquiry",
            url: `${brand.siteUrl.replace(/\/+$/, "")}/account/enquiries`,
          },
      footerNote: isAdmin
        ? "Reply promptly within the 24-hour SLA to maximize conversion."
        : "Our travel expert will reach out shortly with a tailored proposal and best available pricing.",
    }),
  };
}

export function buildAdvisorItineraryEmail(
  brand: EmailBrandContext,
  params: {
    customerName: string;
    planTitle: string;
    destination: string;
    estimatedBudget?: string;
    travelersLabel?: string;
    days: { day: number; title: string; summary: string }[];
  }
): { subject: string; html: string } {
  const safeDays = Array.isArray(params.days) ? params.days.slice(0, 10) : [];
  const itineraryText = safeDays
    .map((d) => `Day ${Number(d?.day) || 1}: ${String(d?.title ?? "").trim()}\n${String(d?.summary ?? "").trim()}`)
    .join("\n\n");

  const details: EmailDetailRow[] = [
    { label: "Destination", value: params.destination || "Curated Holiday", highlight: true },
  ];
  if (params.travelersLabel) details.push({ label: "Travelers", value: params.travelersLabel });
  if (params.estimatedBudget) details.push({ label: "Catalog Estimate", value: params.estimatedBudget });

  return {
    subject: `Your ${brand.brandName} Trip Plan: ${params.planTitle}`,
    html: renderEmailLayout({
      brand,
      preheader: `Here is your personalized ${params.planTitle} itinerary from NIMO AI Tour Advisor.`,
      badgeText: "AI Trip Plan",
      badgeTone: "orange",
      eyebrow: "NIMO AI Tour Advisor",
      heading: params.planTitle || "Your Personalized Trip Plan",
      greeting: `Hi ${params.customerName || "Traveler"},`,
      paragraphs: [
        `Here is the personalized itinerary you explored with NIMO AI Tour Advisor, grounded in our live ${brand.brandName} catalog.`,
      ],
      detailsTitle: "Trip Overview",
      details,
      callout: itineraryText
        ? {
            title: "Day-by-Day Outline",
            body: itineraryText,
          }
        : undefined,
      cta: {
        label: "Open in NIMO AI Advisor",
        url: `${brand.siteUrl.replace(/\/+$/, "")}/advisor`,
      },
      footerNote:
        "Want to customize hotels, flights, or dates? Reply to this email or submit a Quick Enquiry anytime.",
    }),
  };
}
