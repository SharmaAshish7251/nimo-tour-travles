import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { requireAdminSession } from "@/lib/adminAuth";
import { getGeminiConfig } from "@/lib/integrations";

interface LiveModelRow {
  id: string;
  displayName: string;
  description: string;
  inputTokenLimit: number | null;
  outputTokenLimit: number | null;
  latencyMs: number | null;
  status: "ok" | "error" | "listed";
  error?: string;
}

const EXCLUDE_PATTERN =
  /(embed|tts|image|imagen|veo|lyria|robotics|transcribe|audio|aqa|bisect|customtools|computer-use|banana)/i;

function isTextChatGeminiModel(m: any): boolean {
  const rawName = String(m?.name ?? "").replace(/^models\//i, "");
  if (!rawName || !/^(gemini|gemma)/i.test(rawName)) return false;
  if (EXCLUDE_PATTERN.test(rawName)) return false;
  const actions: string[] = Array.isArray(m?.supportedActions)
    ? m.supportedActions.map((a: any) => String(a))
    : [];
  // Keep models supporting generateContent (or when API omits actions array)
  if (actions.length > 0 && !actions.includes("generateContent")) {
    return false;
  }
  return true;
}

async function probeModelLatency(
  ai: GoogleGenAI,
  id: string,
  timeoutMs = 8000
): Promise<{ latencyMs: number | null; status: "ok" | "error"; error?: string }> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await ai.models.generateContent({
      model: id,
      contents: "Reply OK",
      config: {
        abortSignal: controller.signal,
        maxOutputTokens: 8,
      },
    });
    const text = String(resp?.text ?? "").trim();
    const latencyMs = Date.now() - start;
    if (!text) {
      return { latencyMs, status: "error", error: "Empty response" };
    }
    return { latencyMs, status: "ok" };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Probe failed";
    const shortErr = /abort/i.test(msg)
      ? "Timed out (>8s)"
      : /quota|429/i.test(msg)
      ? "Rate/Quota limit"
      : /404|not found/i.test(msg)
      ? "Unavailable"
      : msg.slice(0, 60);
    return { latencyMs: null, status: "error", error: shortErr };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  const auth = await requireAdminSession(true);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json().catch(() => null)) ?? {};
    const benchmark = body?.benchmark !== false;
    const saved = await getGeminiConfig();
    const apiKey = String(body?.geminiApiKey ?? "").trim() || saved.apiKey;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Enter your Gemini API key first to load live models." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const pager = await ai.models.list({ config: { pageSize: 100 } });

    const candidates: LiveModelRow[] = [];
    for await (const m of pager) {
      if (!isTextChatGeminiModel(m)) continue;
      const id = String(m?.name ?? "").replace(/^models\//i, "");
      if (!id || candidates.some((c) => c.id === id)) continue;
      candidates.push({
        id,
        displayName: String(m?.displayName || id),
        description: String(m?.description || "").slice(0, 140),
        inputTokenLimit: Number.isFinite(Number(m?.inputTokenLimit))
          ? Number(m?.inputTokenLimit)
          : null,
        outputTokenLimit: Number.isFinite(Number(m?.outputTokenLimit))
          ? Number(m?.outputTokenLimit)
          : null,
        latencyMs: null,
        status: "listed",
      });
    }

    if (candidates.length === 0) {
      return NextResponse.json(
        { error: "No text-generation Gemini models were returned for this API key." },
        { status: 404 }
      );
    }

    // Prioritize latest/flash/pro models for parallel speed benchmarking (max 8 probes)
    let results = candidates;
    if (benchmark) {
      const toProbe = [...candidates]
        .sort((a, b) => {
          const score = (id: string) =>
            (/gemini-4/i.test(id) ? 40 : 0) +
            (/gemini-3/i.test(id) ? 35 : 0) +
            (/gemini-2\.5/i.test(id) ? 20 : 0) +
            (/flash-lite/i.test(id) ? 15 : 0) +
            (/flash/i.test(id) ? 12 : 0) +
            (/preview/i.test(id) ? -5 : 0);
          return score(b.id) - score(a.id);
        })
        .slice(0, 8);

      const probeIds = new Set(toProbe.map((m) => m.id));
      const probed = await Promise.all(
        toProbe.map(async (m) => {
          const p = await probeModelLatency(ai, m.id);
          return { ...m, ...p };
        })
      );
      const probedMap = new Map(probed.map((p) => [p.id, p]));
      results = candidates.map((c) => (probeIds.has(c.id) ? probedMap.get(c.id) || c : c));
    }

    // Sort: fastest working models first -> listed unprobed -> errored last
    results.sort((a, b) => {
      const rank = (r: LiveModelRow) =>
        r.status === "ok" ? 0 : r.status === "listed" ? 1 : 2;
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      if (a.status === "ok" && b.status === "ok") {
        return (a.latencyMs ?? 999999) - (b.latencyMs ?? 999999);
      }
      return a.id.localeCompare(b.id);
    });

    return NextResponse.json({
      ok: true,
      benchmarked: benchmark,
      total: results.length,
      models: results,
    });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Failed to fetch models from Gemini API.";
    const friendly = /api[_ ]?key|unauthorized|401|403|permission/i.test(msg)
      ? "Invalid Gemini API key or permission denied. Check your key in Google AI Studio."
      : msg;
    return NextResponse.json({ error: friendly }, { status: 400 });
  }
}
