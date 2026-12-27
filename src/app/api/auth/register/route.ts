import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import { createSessionToken, getSessionCookieName } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { getClientIp, isValidEmail, normalizeEmail } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const name = String(body?.name ?? "").trim().slice(0, 120);
    const email = normalizeEmail(body?.email);
    const password = String(body?.password ?? "");
    const phone = String(body?.phone ?? "").trim().slice(0, 30);

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json({ error: "Password must be between 8 and 128 characters" }, { status: 400 });
    }

    const ip = getClientIp(req);
    const rl = checkRateLimit(`register:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many registration attempts. Please retry in ${rl.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }

    await connectDB();
    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json({ error: "Account already exists with this email" }, { status: 409 });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      phone,
      role: "customer",
      isActive: true,
    });
    const sessionUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    };
    const token = await createSessionToken(sessionUser);
    const res = NextResponse.json({ user: sessionUser }, { status: 201 });
    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Unable to create account right now." }, { status: 503 });
  }
}
