import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import { createSessionToken, getSessionCookieName } from "@/lib/auth";
import { User } from "@/models";

const CURRENCIES = new Set(["INR", "USD", "AED", "EUR", "GBP"]);

export async function GET() {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    await connectDB();
    const doc = await User.findById(auth.session.id)
      .select("name email phone avatar role preferredCurrency createdAt")
      .lean();
    if (!doc) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    return NextResponse.json({ profile: doc });
  } catch (err) {
    console.error("Admin profile GET error:", err);
    return NextResponse.json(
      { error: "Failed to load profile." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAdminSession(false);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    await connectDB();

    const user = await User.findById(auth.session.id);
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const changed: string[] = [];

    if (body?.name !== undefined) {
      const nextName = String(body.name).trim().slice(0, 80);
      if (nextName.length < 2) {
        return NextResponse.json(
          { error: "Name must be at least 2 characters." },
          { status: 400 }
        );
      }
      user.name = nextName;
      changed.push("name");
    }

    if (body?.phone !== undefined) {
      user.phone = String(body.phone).trim().slice(0, 30);
      changed.push("phone");
    }

    if (body?.preferredCurrency !== undefined) {
      const c = String(body.preferredCurrency).toUpperCase();
      if (CURRENCIES.has(c)) {
        user.preferredCurrency = c as typeof user.preferredCurrency;
        changed.push("preferredCurrency");
      }
    }

    if (body?.removeAvatar === true) {
      user.avatar = "";
      changed.push("avatar-removed");
    }

    // Optional password change
    if (body?.newPassword !== undefined && String(body.newPassword).length > 0) {
      const currentPassword = String(body?.currentPassword ?? "");
      const newPassword = String(body.newPassword);
      if (newPassword.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters." },
          { status: 400 }
        );
      }
      const ok = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!ok) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
      user.passwordHash = await bcrypt.hash(newPassword, 10);
      changed.push("password");
    }

    if (changed.length === 0) {
      return NextResponse.json(
        { error: "No profile changes provided." },
        { status: 400 }
      );
    }

    await user.save();

    const sessionUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar || undefined,
    };

    const token = await createSessionToken(sessionUser);
    await logAdminAction(sessionUser, "update", "profile", changed.join(", "));

    const res = NextResponse.json({
      ok: true,
      user: sessionUser,
      profile: {
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        avatar: user.avatar || "",
        role: user.role,
        preferredCurrency: user.preferredCurrency || "INR",
        createdAt: user.createdAt,
      },
    });

    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("Admin profile PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to save profile." },
      { status: 500 }
    );
  }
}
