import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { runAdvisorChat } from "@/lib/advisor";
import { getGeminiConfig } from "@/lib/integrations";
import { checkRateLimit } from "@/lib/rateLimit";
import { AiConversation } from "@/models";

const RequestSchema = z.object({
  sessionId: z.string().trim().min(6).max(80).optional(),
  source: z.enum(["drawer", "advisor-page"]).optional().default("drawer"),
  message: z.string().trim().min(1, "Please enter a message.").max(800, "Message is too long."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(1000),
      })
    )
    .max(10)
    .optional(),
  pageContext: z
    .object({
      path: z.string().max(200).optional(),
      packageSlug: z.string().max(140).optional(),
      packageTitle: z.string().max(180).optional(),
    })
    .optional(),
  selectedPackageSlug: z.string().max(140).optional(),
  adults: z.number().int().min(1).max(20).optional(),
});

// Simple daily soft cap counter (resets each UTC day)
let dailyCounter = { day: new Date().toISOString().slice(0, 10), count: 0 };

function consumeDailyQuota(limit: number): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyCounter.day !== today) {
    dailyCounter = { day: today, count: 0 };
  }
  if (dailyCounter.count >= limit) return false;
  dailyCounter.count += 1;
  return true;
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const rl = checkRateLimit(`advisor-chat:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many messages. Please wait a moment and try again." },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request." },
        { status: 400 }
      );
    }

    const cfg = await getGeminiConfig();
    if (!consumeDailyQuota(cfg.dailyLimit)) {
      return NextResponse.json(
        { error: "Daily AI advisor capacity reached. Please use the Quick Enquiry tab!" },
        { status: 429 }
      );
    }

    const session = await getSession().catch(() => null);
    const startedAt = Date.now();
    const result = await runAdvisorChat({
      message: parsed.data.message,
      history: parsed.data.history,
      pageContext: {
        ...parsed.data.pageContext,
        packageSlug: parsed.data.selectedPackageSlug || parsed.data.pageContext?.packageSlug,
      },
      adults: parsed.data.adults,
      sessionUser: session
        ? { email: session.email, userId: session.id, name: session.name }
        : null,
    });
    const latencyMs = Date.now() - startedAt;

    // Persist full conversation turn to MongoDB for Admin Panel visibility (non-blocking)
    const sessionId =
      parsed.data.sessionId || `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const statusLabel: "in-scope" | "not-found" | "denied" = !result.inScope
      ? "denied"
      : result.notFoundInCatalog
      ? "not-found"
      : "in-scope";

    void (async () => {
      try {
        await connectDB();
        const now = new Date();
        await AiConversation.findOneAndUpdate(
          { sessionId },
          {
            $set: {
              userId: session?.id || "",
              userName: session?.name || "Guest Visitor",
              userEmail: session?.email || "",
              source: parsed.data.source || "drawer",
              pagePath: parsed.data.pageContext?.path || "/",
              lastMessage: parsed.data.message.slice(0, 300),
              lastStatus: statusLabel,
              requestedDestination: result.requestedDestination || "",
              lastModel: result.modelUsed || "cached-db",
            },
            $inc: { messageCount: 2 },
            $push: {
              messages: {
                $each: [
                  {
                    role: "user",
                    content: parsed.data.message.slice(0, 1000),
                    createdAt: now,
                  },
                  {
                    role: "assistant",
                    content: String(result.reply ?? "").slice(0, 2000),
                    inScope: result.inScope,
                    notFoundInCatalog: result.notFoundInCatalog,
                    requestedDestination: result.requestedDestination || "",
                    packageTitles: (Array.isArray(result.packages) ? result.packages : []).map((p) => p.title),
                    mode: result.mode,
                    modelUsed: result.modelUsed,
                    latencyMs,
                    createdAt: now,
                  },
                ],
                $slice: -100,
              },
            },
            $setOnInsert: { sessionId },
          },
          { upsert: true }
        );
      } catch (logErr) {
        console.warn("AI conversation log failed:", logErr);
      }
    })();

    return NextResponse.json({ ...result, sessionId, latencyMs });
  } catch (err) {
    console.error("Advisor chat error:", err);
    return NextResponse.json(
      { error: "Unable to process your question right now. Please try again." },
      { status: 500 }
    );
  }
}
