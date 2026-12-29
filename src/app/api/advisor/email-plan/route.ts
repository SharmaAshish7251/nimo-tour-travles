import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildAdvisorItineraryEmail,
  getEmailBrandContext,
} from "@/lib/emailTemplates";
import { sendEmailNotification } from "@/lib/notifications";
import { checkRateLimit } from "@/lib/rateLimit";

const EmailPlanSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  name: z.string().trim().max(100).optional().default("Traveler"),
  planTitle: z.string().trim().min(1).max(160),
  destination: z.string().trim().max(120).optional().default(""),
  estimatedBudget: z.string().trim().max(80).optional().default(""),
  travelersLabel: z.string().trim().max(60).optional().default(""),
  days: z
    .array(
      z.object({
        day: z.number().int().min(1).max(21),
        title: z.string().max(160),
        summary: z.string().max(600),
      })
    )
    .max(12)
    .default([]),
});

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = checkRateLimit(`advisor-email:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many email requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const parsed = EmailPlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const brand = await getEmailBrandContext();
    const { subject, html } = buildAdvisorItineraryEmail(brand, {
      customerName: parsed.data.name || "Traveler",
      planTitle: parsed.data.planTitle,
      destination: parsed.data.destination,
      estimatedBudget: parsed.data.estimatedBudget,
      travelersLabel: parsed.data.travelersLabel,
      days: parsed.data.days,
    });

    const result = await sendEmailNotification({
      to: parsed.data.email,
      subject,
      html,
    });

    if (!result.sent) {
      return NextResponse.json(
        {
          error:
            result.error ||
            "Email service is not configured yet. You can download the PDF plan instead!",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `Your trip plan has been emailed to ${parsed.data.email}!`,
    });
  } catch (err) {
    console.error("Advisor email-plan error:", err);
    return NextResponse.json(
      { error: "Unable to email your trip plan right now." },
      { status: 500 }
    );
  }
}
