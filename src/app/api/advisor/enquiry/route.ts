import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { getSession } from "@/lib/auth";
import {
  buildCustomQuoteEmail,
  getEmailBrandContext,
} from "@/lib/emailTemplates";
import { sendEmailNotification } from "@/lib/notifications";
import { checkRateLimit } from "@/lib/rateLimit";
import { generateRef } from "@/lib/utils";
import { isValidEmail } from "@/lib/validators";
import { Enquiry } from "@/models";

const QuoteSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your name.").max(100),
  customerEmail: z.string().trim().email("Please enter a valid email address."),
  customerPhone: z.string().trim().max(30).optional().default(""),
  destination: z.string().trim().min(2, "Please enter your destination.").max(120),
  travelDates: z.string().trim().max(100).optional().default(""),
  nights: z.number().int().min(1).max(30).optional().default(5),
  adults: z.number().int().min(1).max(20).optional().default(2),
  children: z.number().int().min(0).max(15).optional().default(0),
  budgetText: z.string().trim().max(80).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
  packageTitle: z.string().trim().max(160).optional().default(""),
  chatSummary: z.string().trim().max(3000).optional().default(""),
});

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = checkRateLimit(`advisor-quote:${ip}`, 6, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many quote requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const parsed = QuoteSchema.safeParse({
      ...body,
      nights: Number(body?.nights) || 5,
      adults: Number(body?.adults) || 2,
      children: Number(body?.children) || 0,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check all required fields." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (!isValidEmail(data.customerEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    await connectDB();
    const session = await getSession().catch(() => null);
    const ref = generateRef("ENQ");
    const days = data.nights + 1;
    const combinedNotes = [
      data.budgetText ? `Budget: ${data.budgetText}` : "",
      data.travelDates ? `Preferred Dates: ${data.travelDates}` : "",
      data.notes ? `Notes: ${data.notes}` : "",
      data.chatSummary ? `--- AI Advisor Context ---\n${data.chatSummary}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const enquiry = await Enquiry.create({
      referenceCode: ref,
      userId: session?.id || undefined,
      customerName: data.customerName,
      customerEmail: data.customerEmail.toLowerCase(),
      customerPhone: data.customerPhone,
      title: data.packageTitle || `Custom Trip — ${data.destination}`,
      subtitle: "Submitted via NIMO AI Tour Advisor",
      routeSummary: data.destination,
      coverImage: "/images/figma/raw_20.png",
      nights: data.nights,
      days,
      startDate: data.travelDates || new Date().toISOString().slice(0, 10),
      endDate: "",
      status: "pending",
      quotedPriceBase: 0,
      pax: {
        adults: data.adults,
        children: data.children,
        seniors: 0,
        infants: 0,
      },
      itineraryDays: [],
      travellers: [],
      communication: [
        {
          id: `msg-${Date.now()}`,
          senderName: data.customerName,
          senderRole: "customer",
          message: combinedNotes || `Custom quote request for ${data.destination}.`,
          createdAt: new Date().toLocaleString("en-IN"),
        },
      ],
      notes: combinedNotes
        ? [
            {
              id: `note-${Date.now()}`,
              authorName: "NIMO AI Tour Advisor",
              authorRole: "admin",
              visibility: "internal",
              content: combinedNotes,
              createdAt: new Date().toLocaleString("en-IN"),
            },
          ]
        : [],
    });

    // Email BOTH customer AND admin contactEmail with full submitted details
    const brand = await getEmailBrandContext();
    const customerMail = buildCustomQuoteEmail(brand, {
      audience: "customer",
      referenceCode: ref,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      destination: data.destination,
      travelDates: data.travelDates,
      nights: data.nights,
      adults: data.adults,
      children: data.children,
      budgetText: data.budgetText,
      notes: data.notes,
      packageTitle: data.packageTitle,
    });

    const emailPromises: Promise<unknown>[] = [
      sendEmailNotification({
        to: data.customerEmail,
        subject: customerMail.subject,
        html: customerMail.html,
      }),
    ];

    if (brand.contactEmail && isValidEmail(brand.contactEmail)) {
      const adminMail = buildCustomQuoteEmail(brand, {
        audience: "admin",
        referenceCode: ref,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        destination: data.destination,
        travelDates: data.travelDates,
        nights: data.nights,
        adults: data.adults,
        children: data.children,
        budgetText: data.budgetText,
        notes: combinedNotes,
        packageTitle: data.packageTitle,
      });
      emailPromises.push(
        sendEmailNotification({
          to: brand.contactEmail,
          subject: adminMail.subject,
          html: adminMail.html,
        })
      );
    }

    await Promise.allSettled(emailPromises);

    return NextResponse.json({
      ok: true,
      referenceCode: enquiry.referenceCode,
      message: `Request ${enquiry.referenceCode} raised! A confirmation email has been sent to ${data.customerEmail}.`,
    });
  } catch (err) {
    console.error("Advisor enquiry error:", err);
    return NextResponse.json(
      { error: "Unable to submit your custom quote request right now." },
      { status: 500 }
    );
  }
}
