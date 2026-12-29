"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import {
  faEnvelope,
  faFloppyDisk,
  faCopy,
  faCheck,
  faPaperPlane,
  faCircleCheck,
  faTriangleExclamation,
  faArrowRight,
  faWandMagicSparkles,
  faBolt,
  faGaugeHigh,
} from "@fortawesome/free-solid-svg-icons";
import { TravelLoader } from "@/components/TravelLoader";

interface LiveAiModelRow {
  id: string;
  displayName: string;
  description: string;
  inputTokenLimit: number | null;
  outputTokenLimit: number | null;
  latencyMs: number | null;
  status: "ok" | "error" | "listed";
  error?: string;
}

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
  onOpenInstagram?: () => void;
}

export function IntegrationsSettingsTab({ showToast, onOpenInstagram }: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [copiedCb, setCopiedCb] = useState(false);

  const [callbackUrl, setCallbackUrl] = useState("");
  const [igMeta, setIgMeta] = useState({
    appIdMasked: "",
    hasAppSecret: false,
    appConfigured: false,
    appSource: "none",
    connected: false,
    oauthConnected: false,
    handle: "@ashish_sharma_lara",
    expiresAt: null as string | null,
  });

  const [igAppId, setIgAppId] = useState("");
  const [igAppSecret, setIgAppSecret] = useState("");

  const [emailProvider, setEmailProvider] = useState<"resend" | "smtp" | "none">("none");
  const [emailFrom, setEmailFrom] = useState("NIMO-Travels <info@nimotravels.com>");
  const [resendApiKey, setResendApiKey] = useState("");
  const [resendKeyMasked, setResendKeyMasked] = useState("");
  const [hasResendKey, setHasResendKey] = useState(false);
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [hasSmtpPass, setHasSmtpPass] = useState(false);
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [testTo, setTestTo] = useState("");

  // NIMO AI Tour Advisor (Gemini)
  const [aiEnabled, setAiEnabled] = useState(true);
  const [aiModel, setAiModel] = useState("gemini-3.8-flash");
  const [liveAiModels, setLiveAiModels] = useState<LiveAiModelRow[]>([]);
  const [loadingAiModels, setLoadingAiModels] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [geminiKeyMasked, setGeminiKeyMasked] = useState("");
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiGreeting, setAiGreeting] = useState(
    "Hi! I'm NIMO AI Tour Advisor. Ask me about our packages, destinations, prices, FAQs, or custom trip quotes!"
  );
  const [aiDailyLimit, setAiDailyLimit] = useState(250);
  const [testingAi, setTestingAi] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/integrations", { cache: "no-store" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        showToast(d?.error || "Admin privileges required to view integrations", "error");
        return;
      }
      const d = await res.json();
      setCallbackUrl(String(d?.callbackUrl || ""));
      if (d?.instagram) setIgMeta(d.instagram);
      if (d?.email) {
        setEmailProvider(
          d.email.provider === "resend" || d.email.provider === "smtp" ? d.email.provider : "none"
        );
        setEmailFrom(String(d.email.from || "NIMO-Travels <info@nimotravels.com>"));
        setHasResendKey(Boolean(d.email.hasResendKey));
        setResendKeyMasked(String(d.email.resendKeyMasked || ""));
        setSmtpHost(String(d.email.smtpHost || ""));
        setSmtpPort(Number(d.email.smtpPort) || 587);
        setSmtpUser(String(d.email.smtpUser || ""));
        setHasSmtpPass(Boolean(d.email.hasSmtpPass));
        setSmtpSecure(Boolean(d.email.smtpSecure));
        setEmailConfigured(Boolean(d.email.configured));
      }
      if (d?.ai) {
        setAiEnabled(d.ai.enabled !== false);
        setAiModel(String(d.ai.model || "gemini-3.8-flash"));
        setHasGeminiKey(Boolean(d.ai.hasKey));
        setGeminiKeyMasked(String(d.ai.keyMasked || ""));
        setAiConfigured(Boolean(d.ai.configured));
        setAiGreeting(
          String(
            d.ai.greeting ||
              "Hi! I'm NIMO AI Tour Advisor. Ask me about our packages, destinations, prices, FAQs, or custom trip quotes!"
          )
        );
        setAiDailyLimit(Number(d.ai.dailyLimit) || 250);
      }
    } catch {
      showToast("Network error loading integrations", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instagramAppId: igAppId.trim() || undefined,
          instagramAppSecret: igAppSecret.trim() || undefined,
          emailProvider,
          emailFrom,
          resendApiKey: resendApiKey.trim() || undefined,
          smtpHost,
          smtpPort: Math.max(1, Math.min(65535, Math.round(Number(smtpPort) || 587))),
          smtpUser,
          smtpPass: smtpPass.trim() || undefined,
          smtpSecure,
          aiEnabled,
          aiModel,
          geminiApiKey: geminiApiKey.trim() || undefined,
          aiGreeting,
          aiDailyLimit: Math.max(10, Math.min(10000, Math.round(Number(aiDailyLimit) || 250))),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Failed to save integrations", "error");
        return;
      }
      setIgAppId("");
      setIgAppSecret("");
      setResendApiKey("");
      setSmtpPass("");
      setGeminiApiKey("");
      showToast("Integration settings saved securely!");
      await load();
    } catch {
      showToast("Network error saving integrations", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTestingEmail(true);
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: testTo.trim() || undefined,
          emailProvider,
          emailFrom,
          resendApiKey: resendApiKey.trim() || undefined,
          smtpHost,
          smtpPort: Math.max(1, Math.min(65535, Math.round(Number(smtpPort) || 587))),
          smtpUser,
          smtpPass: smtpPass.trim() || undefined,
          smtpSecure,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Could not send test email", "error");
        return;
      }
      showToast("Test email sent! Click Save Integrations to keep these settings.");
    } catch {
      showToast("Network error sending test email", "error");
    } finally {
      setTestingEmail(false);
    }
  };

  const handleLoadAndRankModels = async () => {
    setLoadingAiModels(true);
    setAiTestResult(null);
    try {
      const res = await fetch("/api/admin/integrations/models-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          geminiApiKey: geminiApiKey.trim() || undefined,
          benchmark: true,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = String(d?.error || "Could not fetch live Gemini models.");
        setAiTestResult({ ok: false, message: msg });
        showToast(msg, "error");
        return;
      }
      const rows: LiveAiModelRow[] = Array.isArray(d?.models) ? d.models : [];
      setLiveAiModels(rows);
      const fastest = rows.find((r) => r.status === "ok");
      showToast(
        fastest
          ? `Loaded ${rows.length} models! Fastest: ${fastest.id} (${fastest.latencyMs}ms)`
          : `Loaded ${rows.length} live Gemini models.`
      );
    } catch {
      showToast("Network error loading Gemini models.", "error");
    } finally {
      setLoadingAiModels(false);
    }
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    setAiTestResult(null);
    try {
      const res = await fetch("/api/admin/integrations/test-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          geminiApiKey: geminiApiKey.trim() || undefined,
          aiModel,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = String(d?.error || "Gemini connection test failed.");
        setAiTestResult({ ok: false, message: msg });
        showToast(msg, "error");
        return;
      }
      const msg = `Connected to ${d?.model || aiModel} (${Number(d?.latencyMs) || 0}ms). Click Save Integrations to persist!`;
      setAiTestResult({ ok: true, message: msg });
      showToast(msg);
    } catch {
      const msg = "Network error testing Gemini connection.";
      setAiTestResult({ ok: false, message: msg });
      showToast(msg, "error");
    } finally {
      setTestingAi(false);
    }
  };

  const copyCallback = async () => {
    if (!callbackUrl) return;
    try {
      await navigator.clipboard.writeText(callbackUrl);
      setCopiedCb(true);
      showToast("Redirect URI copied!");
      setTimeout(() => setCopiedCb(false), 1800);
    } catch {
      showToast("Could not copy URL", "error");
    }
  };

  if (loading) {
    return (
      <div className="card-vt p-6">
        <TravelLoader compact label="Loading integrations..." />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Instagram API Configuration */}
      <div className="card-vt space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] text-white">
              <FontAwesomeIcon icon={faInstagram} className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-navy">Instagram API (Meta OAuth)</h2>
              <p className="text-[11px] text-muted">
                Stored securely in MongoDB (never exposed to the browser) — no need to edit .env files.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
              igMeta.connected
                ? "bg-emerald-50 text-emerald-700"
                : igMeta.appConfigured
                ? "bg-blue-50 text-blue-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <FontAwesomeIcon
              icon={igMeta.connected ? faCircleCheck : faTriangleExclamation}
              className="h-3 w-3"
              aria-hidden="true"
            />
            {igMeta.connected
              ? `Connected (${igMeta.handle})`
              : igMeta.appConfigured
              ? "App Keys Saved — Ready to Connect"
              : "Not Configured"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div>
            <label htmlFor="int-ig-id" className="mb-1 block font-bold text-navy">
              Instagram App ID {igMeta.appIdMasked && <span className="font-normal text-muted">({igMeta.appIdMasked})</span>}
            </label>
            <input
              id="int-ig-id"
              value={igAppId}
              onChange={(e) => setIgAppId(e.target.value)}
              placeholder={igMeta.appIdMasked ? "Leave blank to keep saved ID" : "Paste Instagram App ID"}
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="int-ig-sec" className="mb-1 block font-bold text-navy">
              Instagram App Secret {igMeta.hasAppSecret && <span className="font-normal text-emerald-700">(Saved)</span>}
            </label>
            <input
              id="int-ig-sec"
              type="password"
              value={igAppSecret}
              onChange={(e) => setIgAppSecret(e.target.value)}
              placeholder={igMeta.hasAppSecret ? "Leave blank to keep saved Secret" : "Paste Instagram App Secret"}
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
            />
          </div>
        </div>

        {callbackUrl && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#e6e9f2] bg-[#f8f9fc] px-3.5 py-2.5 text-[11px]">
            <span className="font-bold text-navy">Redirect URI:</span>
            <code className="min-w-0 flex-1 truncate text-[10px] text-gray-800">{callbackUrl}</code>
            <button
              type="button"
              onClick={copyCallback}
              className="inline-flex items-center gap-1 rounded-full border border-[#e3e6ee] bg-white px-2.5 py-1 text-[10px] font-bold text-navy hover:bg-peach"
            >
              <FontAwesomeIcon icon={copiedCb ? faCheck : faCopy} className="h-2.5 w-2.5" aria-hidden="true" />
              {copiedCb ? "Copied" : "Copy"}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/admin/instagram/oauth/start"
            className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] px-5 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
          >
            <FontAwesomeIcon icon={faInstagram} className="h-3.5 w-3.5" aria-hidden="true" />
            {igMeta.oauthConnected ? "Reconnect Instagram" : "Connect with Instagram"}
          </a>
          {onOpenInstagram && (
            <button
              type="button"
              onClick={onOpenInstagram}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] px-4 text-xs font-bold text-navy hover:bg-[#f8f9fc]"
            >
              Manage Feed Posts
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Email & SMTP Configuration */}
      <div className="card-vt space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-peach text-primary">
              <FontAwesomeIcon icon={faEnvelope} className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-navy">Email &amp; SMTP Setup</h2>
              <p className="text-[11px] text-muted">
                Used for enquiry replies, booking status updates &amp; trip confirmation emails.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
              emailConfigured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
            }`}
          >
            <FontAwesomeIcon
              icon={emailConfigured ? faCircleCheck : faTriangleExclamation}
              className="h-3 w-3"
              aria-hidden="true"
            />
            {emailConfigured ? `Configured (${emailProvider.toUpperCase()})` : "Not Configured"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div>
            <label htmlFor="int-em-prov" className="mb-1 block font-bold text-navy">Email Provider</label>
            <select
              id="int-em-prov"
              value={emailProvider}
              onChange={(e) => setEmailProvider(e.target.value as typeof emailProvider)}
              className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2.5 outline-none focus:border-primary"
            >
              <option value="none">Disabled (Dev Log Only)</option>
              <option value="resend">Resend API (Recommended — Instant)</option>
              <option value="smtp">Custom SMTP Server</option>
            </select>
          </div>
          <div>
            <label htmlFor="int-em-from" className="mb-1 block font-bold text-navy">From Address</label>
            <input
              id="int-em-from"
              value={emailFrom}
              onChange={(e) => setEmailFrom(e.target.value)}
              placeholder="NIMO-Travels <info@yourdomain.com>"
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
            />
          </div>
        </div>

        {emailProvider === "resend" && (
          <div className="text-xs">
            <label htmlFor="int-resend-key" className="mb-1 block font-bold text-navy">
              Resend API Key {hasResendKey && <span className="font-normal text-emerald-700">({resendKeyMasked || "Saved"})</span>}
            </label>
            <input
              id="int-resend-key"
              type="password"
              value={resendApiKey}
              onChange={(e) => setResendApiKey(e.target.value)}
              placeholder={hasResendKey ? "Leave blank to keep saved API key" : "re_..."}
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
            />
          </div>
        )}

        {emailProvider === "smtp" && (
          <div className="space-y-3 rounded-2xl border border-[#eceef4] bg-[#fafbfe] p-4 text-xs">
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
              For Gmail (smtp.gmail.com), use a 16-character Google App Password (Port 587 TLS or Port 465 SSL) instead of your regular Gmail password. Enable 2-Step Verification in your Google Account to generate one.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-bold text-navy">SMTP Host</label>
                <input
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  placeholder="smtp.gmail.com"
                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">Port</label>
                <input
                  type="number"
                  min={1}
                  max={65535}
                  step={1}
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(Math.round(Number(e.target.value) || 587))}
                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">SMTP Username</label>
                <input
                  value={smtpUser}
                  onChange={(e) => setSmtpUser(e.target.value)}
                  placeholder="info@yourdomain.com"
                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-navy">
                  SMTP Password {hasSmtpPass && <span className="font-normal text-emerald-700">(Saved)</span>}
                </label>
                <input
                  type="password"
                  value={smtpPass}
                  onChange={(e) => setSmtpPass(e.target.value)}
                  placeholder={hasSmtpPass ? "Leave blank to keep saved password" : "App password"}
                  className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 font-bold text-navy">
                <input
                  type="checkbox"
                  checked={smtpSecure}
                  onChange={(e) => setSmtpSecure(e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Use SSL/TLS (465)
              </label>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f2f7] pt-4">
          <div className="flex flex-1 flex-wrap items-center gap-2 text-xs">
            <input
              type="email"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="Test recipient email (optional)"
              className="min-w-[200px] flex-1 rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary sm:max-w-xs"
            />
            <button
              type="button"
              disabled={testingEmail}
              onClick={handleSendTest}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] px-4 font-bold text-navy hover:bg-peach hover:text-primary disabled:opacity-50"
            >
              <FontAwesomeIcon icon={faPaperPlane} className="h-3 w-3" aria-hidden="true" />
              {testingEmail ? "Sending..." : "Send Test Email"}
            </button>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="btn-primary min-h-[40px] text-xs disabled:opacity-60"
          >
            <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Saving..." : "Save Integrations"}
          </button>
        </div>
      </div>

      {/* 3. NIMO AI Tour Advisor (Google Gemini) */}
      <div className="card-vt space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white">
              <FontAwesomeIcon icon={faWandMagicSparkles} className="h-4 w-4 text-primary" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-navy">NIMO AI Tour Advisor (Google Gemini)</h2>
              <p className="text-[11px] text-muted">
                Strict portal-only, MongoDB-grounded advisor. Falls back to smart DB search when no key is added.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#e3e6ee] bg-white px-3 py-1 text-[11px] font-bold text-navy">
              <input
                type="checkbox"
                checked={aiEnabled}
                onChange={(e) => setAiEnabled(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#eb662b]"
              />
              {aiEnabled ? "Enabled" : "Disabled"}
            </label>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                aiConfigured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
              }`}
            >
              <FontAwesomeIcon
                icon={aiConfigured ? faCircleCheck : faTriangleExclamation}
                className="h-3 w-3"
                aria-hidden="true"
              />
              {aiConfigured ? `Gemini Ready (${aiModel})` : "Fallback DB Mode"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div>
            <label htmlFor="int-ai-key" className="mb-1 block font-bold text-navy">
              Gemini API Key{" "}
              {hasGeminiKey && (
                <span className="font-normal text-emerald-700">
                  ({geminiKeyMasked || "Saved"})
                </span>
              )}
            </label>
            <input
              id="int-ai-key"
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder={hasGeminiKey ? "Leave blank to keep saved key" : "AIza..."}
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="int-ai-model" className="mb-1 block font-bold text-navy">
              Active Model ID (Custom or Select Below)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="int-ai-model"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder="e.g. gemini-3.8-flash or any custom model ID"
                className="min-w-0 flex-1 rounded-xl border border-[#e3e6ee] bg-white px-3.5 py-2.5 font-mono text-[11px] outline-none focus:border-primary"
              />
              <button
                type="button"
                disabled={loadingAiModels}
                onClick={handleLoadAndRankModels}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#e3e6ee] bg-[#f8f9fc] px-3.5 text-[11px] font-bold text-navy transition hover:border-primary hover:bg-peach hover:text-primary disabled:opacity-50"
              >
                <FontAwesomeIcon icon={faGaugeHigh} className="h-3 w-3 text-primary" aria-hidden="true" />
                {loadingAiModels ? "Benchmarking..." : "Fetch & Rank by Speed"}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-muted">
              Click Fetch &amp; Rank by Speed to load live models from your API key and sort fastest → slowest, or type any custom model ID.
            </p>
          </div>
        </div>

        {/* Live Benchmarked Models List */}
        {liveAiModels.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-[#eceef4] bg-[#fafbfe] p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-navy">
                Live Models Sorted by Response Time ({liveAiModels.length})
              </p>
              <span className="text-[10px] text-muted">Click any model to select it</span>
            </div>
            <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {liveAiModels.map((m) => {
                const selected = m.id === aiModel.trim();
                const speedClass =
                  m.status === "ok"
                    ? (m.latencyMs ?? 9999) < 800
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : (m.latencyMs ?? 9999) < 2000
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                    : m.status === "error"
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-[#f1f3f9] text-muted border-[#e3e6ee]";

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAiModel(m.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      selected
                        ? "border-primary bg-peach/70 shadow-sm"
                        : "border-[#e6e9f2] bg-white hover:border-primary/40"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-bold text-navy">{m.displayName}</span>
                        <code className="rounded bg-[#f1f3f9] px-1.5 py-0.5 text-[10px] text-gray-700">
                          {m.id}
                        </code>
                        {selected && (
                          <span className="rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                            Active
                          </span>
                        )}
                      </div>
                      {m.description && (
                        <p className="mt-0.5 truncate text-[10px] text-muted">{m.description}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {m.inputTokenLimit && (
                        <span className="hidden text-[10px] text-muted sm:inline">
                          {Math.round(m.inputTokenLimit / 1000)}k ctx
                        </span>
                      )}
                      <span className={`inline-flex min-w-[78px] items-center justify-center rounded-full border px-2.5 py-1 text-[10px] font-bold ${speedClass}`}>
                        {m.status === "ok"
                          ? `${m.latencyMs} ms`
                          : m.status === "error"
                          ? m.error || "Unavailable"
                          : "Listed"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="int-ai-greet" className="mb-1 block font-bold text-navy">
              Default Advisor Greeting
            </label>
            <input
              id="int-ai-greet"
              value={aiGreeting}
              onChange={(e) => setAiGreeting(e.target.value)}
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="int-ai-cap" className="mb-1 block font-bold text-navy">
              Daily Chat Cap
            </label>
            <input
              id="int-ai-cap"
              type="number"
              min={10}
              max={10000}
              step={10}
              value={aiDailyLimit}
              onChange={(e) => setAiDailyLimit(Math.max(10, Number(e.target.value) || 250))}
              className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 outline-none focus:border-primary"
            />
          </div>
        </div>

        {aiTestResult && (
          <p
            role="status"
            className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
              aiTestResult.ok
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {aiTestResult.message}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0f2f7] pt-4">
          <button
            type="button"
            disabled={testingAi}
            onClick={handleTestAi}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e3e6ee] px-4 text-xs font-bold text-navy hover:bg-peach hover:text-primary disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faBolt} className="h-3 w-3 text-primary" aria-hidden="true" />
            {testingAi ? "Testing..." : "Test Connection"}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="btn-primary min-h-[40px] text-xs disabled:opacity-60"
          >
            <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? "Saving..." : "Save Integrations"}
          </button>
        </div>
      </div>
    </div>
  );
}
