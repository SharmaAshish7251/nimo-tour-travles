import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { isValidEmail } from "@/lib/validators";
import { NewsletterSubscriber } from "@/models";

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = checkRateLimit(`newsletter:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const email = String(body?.email ?? "").trim().toLowerCase();
    const source = String(body?.source ?? "footer").trim().slice(0, 40) || "footer";

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    await connectDB();
    const existing = await NewsletterSubscriber.findOne({ email }).lean();
    if (existing && (existing as any).status === "subscribed") {
      return NextResponse.json({
        ok: true,
        alreadySubscribed: true,
        message: "You're already subscribed to exclusive holiday deals!",
      });
    }

    await NewsletterSubscriber.findOneAndUpdate(
      { email },
      { $set: { email, source, status: "subscribed" } },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      ok: true,
      alreadySubscribed: false,
      message: "Subscribed! Watch your inbox for curated holiday deals.",
    });
  } catch (err) {
    console.error("Newsletter subscribe error:", err);
    return NextResponse.json(
      { error: "Unable to subscribe right now. Please try again later." },
      { status: 500 }
    );
  }
}
