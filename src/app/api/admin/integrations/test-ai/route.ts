import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { requireAdminSession } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/audit";
import {
  getGeminiConfig,
  normalizeGeminiModelId,
} from "@/lib/integrations";

export async function POST(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const saved = await getGeminiConfig();

    const apiKey = String(body?.geminiApiKey ?? "").trim() || saved.apiKey;
    const model = normalizeGeminiModelId(body?.aiModel || saved.model);

    if (!apiKey) {
      return NextResponse.json(
        { error: "Enter a Gemini API key first before testing the connection." },
        { status: 400 }
      );
    }

    const startedAt = Date.now();
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: "Reply with the exact word OK.",
    });
    const latencyMs = Date.now() - startedAt;
    const text = String(response?.text ?? "").trim();

    if (!text) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please verify your API key and model." },
        { status: 400 }
      );
    }

    await logAdminAction(auth.session, "test-ai", "integrations", model);
    return NextResponse.json({
      ok: true,
      model,
      latencyMs,
      reply: text.slice(0, 40),
    });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to connect to Google Gemini API.";
    const friendly = /api[_ ]?key|unauthorized|401|403|permission/i.test(msg)
      ? "Invalid Gemini API key or permission denied. Check your key in Google AI Studio."
      : /not found|404|model/i.test(msg)
      ? `Selected model is unavailable for this API key. Try Gemini 3.8 Flash or Gemini 3.5 Flash-Lite.`
      : /quota|429|rate/i.test(msg)
      ? "Gemini quota or rate limit exceeded. Wait a moment or try Gemini 3.5 Flash-Lite."
      : msg;

    return NextResponse.json({ error: friendly }, { status: 400 });
  }
}
