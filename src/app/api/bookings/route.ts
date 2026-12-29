import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Booking, Package } from "@/models";
import { getSession } from "@/lib/auth";
import { buildNewBookingEmail, getEmailBrandContext } from "@/lib/emailTemplates";
import { sendEmailNotification } from "@/lib/notifications";
import { isValidEmail, normalizeEmail } from "@/lib/validators";
import { formatPrice, generateRef } from "@/lib/utils";

export async function GET() {
  try {
    const session = await getSession();
    await connectDB();
    const query =
      session && (session.role === "admin" || session.role === "agent")
        ? {}
        : session
        ? { $or: [{ userId: session.id }, { customerEmail: session.email }] }
        : { referenceCode: "__none__" };
    const bookings = await Booking.find(query).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ bookings });
  } catch {
    return NextResponse.json({ bookings: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const today = new Date().toISOString().slice(0, 10);
    const defaultEnd = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    const startDate = String(body?.startDate || today);
    const endDate = String(body?.endDate || defaultEnd);

    if (startDate < today) {
      return NextResponse.json(
        { error: "Back-date booking is not allowed. Please select today or a future date." },
        { status: 400 }
      );
    }
    if (endDate < startDate) {
      return NextResponse.json(
        { error: "End date cannot be earlier than start date." },
        { status: 400 }
      );
    }

    const session = await getSession();
    const customerName = String(body?.customerName || session?.name || "").trim().slice(0, 120);
    const customerEmail = normalizeEmail(body?.customerEmail || session?.email || "");
    const customerPhone = String(body?.customerPhone ?? "").trim().slice(0, 30);
    const customerMessage = String(body?.message ?? "").trim().slice(0, 2000);

    if (!customerName || !isValidEmail(customerEmail)) {
      return NextResponse.json(
        { error: "A valid customer name and email are required to create a booking." },
        { status: 400 }
      );
    }

    const adults = Math.max(1, Math.min(50, Math.floor(Number(body?.pax?.adults) || 2)));
    const children = Math.max(0, Math.min(50, Math.floor(Number(body?.pax?.children) || 0)));
    const infants = Math.max(0, Math.min(20, Math.floor(Number(body?.pax?.infants) || 0)));
    const seniorCitizens = Math.max(0, Math.min(50, Math.floor(Number(body?.pax?.seniorCitizens) || 0)));

    const referenceCode = generateRef("BK");
    try {
      await connectDB();

      // Derive authoritative baseline pricing from DB package when packageSlug is supplied
      let computedPrice = Number(body?.totalPriceBase);
      if (body?.packageSlug) {
        const pkg = await Package.findOne({ slug: String(body.packageSlug) }).lean();
        if (pkg) {
          const perPerson = Number(pkg.basePricePerPerson) || 0;
          const taxPct = Number(pkg.taxPercent) || 0;
          const billableHeadcount = adults + seniorCitizens + children * 0.75;
          const subtotal = Math.round(perPerson * billableHeadcount);
          const serverFloor = Math.round(subtotal * (1 + taxPct / 100));
          // Prevent client-side downward price tampering while allowing upgrades/add-ons
          computedPrice = Number.isFinite(computedPrice) && computedPrice >= serverFloor ? computedPrice : serverFloor;
        }
      }

      if (!Number.isFinite(computedPrice) || computedPrice <= 0) {
        return NextResponse.json(
          { error: "Invalid booking total price." },
          { status: 400 }
        );
      }

      const nowLabel = new Date().toLocaleString("en-IN");
      const created = await Booking.create({
        referenceCode,
        userId: session?.id,
        customerName,
        customerEmail,
        customerPhone,
        packageSlug: body?.packageSlug ? String(body.packageSlug) : undefined,
        title: String(body?.title || "Holiday Booking").trim().slice(0, 180),
        subtitle: String(body?.subtitle ?? "").trim().slice(0, 240),
        routeSummary: String(body?.routeSummary ?? "").trim().slice(0, 240),
        coverImage: String(body?.coverImage || "/images/figma/raw_20.png"),
        nights: Math.max(1, Math.min(60, Math.floor(Number(body?.nights) || 4))),
        days: Math.max(1, Math.min(61, Math.floor(Number(body?.days) || 5))),
        startDate,
        endDate,
        status: "upcoming",
        paymentStatus: "unpaid",
        totalPriceBase: Math.round(computedPrice),
        paidAmountBase: 0,
        pax: { adults, children, infants, seniorCitizens },
        itineraryDays: Array.isArray(body?.itineraryDays) ? body.itineraryDays : [],
        communication: customerMessage
          ? [
              {
                id: `msg-${Date.now()}`,
                senderName: customerName,
                senderRole: "customer",
                message: customerMessage,
                createdAt: nowLabel,
              },
            ]
          : [],
        notes: customerMessage
          ? [
              {
                id: `note-${Date.now()}`,
                authorName: customerName,
                authorRole: "customer",
                visibility: "shared",
                content: customerMessage,
                createdAt: nowLabel,
              },
            ]
          : [],
      });

      // Send branded booking confirmation emails to BOTH customer and admin contactEmail
      const emailSent = { customer: false, admin: false };
      try {
        const brand = await getEmailBrandContext();
        const totalPriceText = formatPrice(Math.round(computedPrice), "INR");

        const customerMail = buildNewBookingEmail(brand, {
          audience: "customer",
          bookingRef: created.referenceCode,
          customerName,
          customerEmail,
          customerPhone,
          tripTitle: created.title,
          routeSummary: created.routeSummary,
          startDate,
          endDate,
          nights: created.nights,
          days: created.days,
          adults,
          children,
          totalPriceText,
          message: customerMessage,
        });

        const tasks: Promise<void>[] = [
          sendEmailNotification({
            to: customerEmail,
            subject: customerMail.subject,
            html: customerMail.html,
          }).then((r) => {
            emailSent.customer = Boolean(r?.sent);
            if (!r?.sent) console.warn("Customer booking email not sent:", r?.provider, r?.error);
          }),
        ];

        if (brand.contactEmail && isValidEmail(brand.contactEmail)) {
          const adminMail = buildNewBookingEmail(brand, {
            audience: "admin",
            bookingRef: created.referenceCode,
            customerName,
            customerEmail,
            customerPhone,
            tripTitle: created.title,
            routeSummary: created.routeSummary,
            startDate,
            endDate,
            nights: created.nights,
            days: created.days,
            adults,
            children,
            totalPriceText,
            message: customerMessage,
          });
          tasks.push(
            sendEmailNotification({
              to: brand.contactEmail,
              subject: adminMail.subject,
              html: adminMail.html,
            }).then((r) => {
              emailSent.admin = Boolean(r?.sent);
              if (!r?.sent) console.warn("Admin booking email not sent:", r?.provider, r?.error);
            })
          );
        }

        await Promise.allSettled(tasks);
      } catch (mailErr) {
        console.error("Booking email dispatch error:", mailErr);
      }

      return NextResponse.json({ booking: created, emailSent }, { status: 201 });
    } catch (err) {
      console.error("Booking creation error:", err);
      return NextResponse.json(
        { error: "Unable to create booking right now. Please try again shortly." },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid booking payload" }, { status: 400 });
  }
}
