"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import {
  faPlus,
  faTrash,
  faPenToSquare,
  faRotate,
  faCircleCheck,
  faCircleInfo,
  faPlay,
  faClone,
  faHeart,
  faGear,
} from "@fortawesome/free-solid-svg-icons";
import { TravelLoader } from "@/components/TravelLoader";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
  onRequestDelete: (label: string, onConfirm: () => Promise<void>) => void;
  onOpenSettings?: () => void;
}

const EMPTY_FORM = {
  id: "",
  caption: "",
  image: "/images/figma/raw_5.jpeg",
  permalink: "https://www.instagram.com/ashish_sharma_lara/",
  mediaType: "IMAGE" as "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM",
  likes: 0,
  displayOrder: 0,
  isActive: true,
};

export function InstagramPanel({ showToast, onRequestDelete, onOpenSettings }: Props) {
  const [posts, setPosts] = useState<any[]>([]);
  const [livePreview, setLivePreview] = useState<any[]>([]);
  const [handle, setHandle] = useState("@ashish_sharma_lara");
  const [tokenConfigured, setTokenConfigured] = useState(false);
  const [oauthConnected, setOauthConnected] = useState(false);
  const [appConfigured, setAppConfigured] = useState(false);
  const [callbackUrl, setCallbackUrl] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [copiedCb, setCopiedCb] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingHandle, setSavingHandle] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const load = async () => {
    setLoading(true);
    try {
      const [res, pubRes] = await Promise.all([
        fetch("/api/admin/instagram", { cache: "no-store" }),
        fetch("/api/instagram?limit=6", { cache: "no-store" }),
      ]);
      if (res.ok) {
        const d = await res.json();
        setPosts(Array.isArray(d?.posts) ? d.posts : []);
        setHandle(String(d?.handle || "@ashish_sharma_lara"));
        setTokenConfigured(Boolean(d?.tokenConfigured));
        setOauthConnected(Boolean(d?.oauthConnected));
        setAppConfigured(Boolean(d?.appConfigured));
        setCallbackUrl(String(d?.callbackUrl || ""));
        setExpiresAt(d?.expiresAt ? String(d.expiresAt) : null);
      } else {
        showToast("Could not load Instagram feed settings", "error");
      }
      if (pubRes.ok) {
        const p = await pubRes.json();
        if (p?.source === "meta" && Array.isArray(p?.posts)) {
          setLivePreview(p.posts);
        } else {
          setLivePreview([]);
        }
      }
    } catch {
      showToast("Network error loading Instagram feed", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const igOk = params.get("ig_connected");
      const igErr = params.get("ig_error");
      if (igOk === "1") {
        showToast("Instagram account connected! Live feed synced.");
      } else if (igErr) {
        const msgMap: Record<string, string> = {
          missing_app_config: "Add INSTAGRAM_APP_ID & INSTAGRAM_APP_SECRET to .env and restart the server first.",
          denied: "Instagram login was cancelled or denied.",
          invalid_state: "OAuth state verification failed. Please try again.",
          token_exchange_failed: "Meta rejected the authorization code. Check your Redirect URL.",
          oauth_exception: "Unexpected error connecting to Instagram.",
        };
        showToast(msgMap[igErr] || "Could not connect Instagram account.", "error");
      }
      if (igOk || igErr) {
        params.delete("ig_connected");
        params.delete("ig_error");
        const clean = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`;
        window.history.replaceState({}, "", clean);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDisconnect = async () => {
    setDisconnecting(true);
    try {
      const res = await fetch("/api/admin/instagram/oauth/disconnect", { method: "POST" });
      if (res.ok) {
        showToast("Instagram account disconnected");
        await load();
      } else {
        showToast("Admin privileges required to disconnect", "error");
      }
    } finally {
      setDisconnecting(false);
    }
  };

  const handleCopyCallback = async () => {
    if (!callbackUrl) return;
    try {
      await navigator.clipboard.writeText(callbackUrl);
      setCopiedCb(true);
      showToast("Redirect Callback URL copied!");
      setTimeout(() => setCopiedCb(false), 1800);
    } catch {
      showToast("Could not copy URL", "error");
    }
  };

  const handleSaveHandle = async () => {
    setSavingHandle(true);
    try {
      const res = await fetch("/api/admin/instagram", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setHandle(d?.handle || handle);
        showToast("Instagram handle saved!");
      } else {
        showToast(d?.error || "Failed to save handle", "error");
      }
    } finally {
      setSavingHandle(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.image.trim()) {
      showToast("Please upload or choose a cover image", "error");
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const res = await fetch("/api/admin/instagram", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id || undefined,
          caption: form.caption,
          image: form.image,
          permalink: form.permalink,
          mediaType: form.mediaType,
          likes: Math.max(0, Math.round(Number(form.likes) || 0)),
          displayOrder: Math.round(Number(form.displayOrder) || 0),
          isActive: form.isActive,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(isEdit ? "Instagram post updated!" : "Curated Instagram post added!");
        setForm({ ...EMPTY_FORM });
        await load();
      } else {
        showToast(d?.error || "Could not save post", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (post: any) => {
    const res = await fetch("/api/admin/instagram", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: post._id, isActive: !post.isActive }),
    });
    if (res.ok) {
      showToast(post.isActive ? "Post hidden" : "Post visible on Home");
      await load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-navy">
            <FontAwesomeIcon icon={faInstagram} className="h-6 w-6 text-[#c13584]" aria-hidden="true" />
            Instagram Feed (Hybrid)
          </h1>
          <p className="text-xs text-muted">
            Automatically syncs via Meta Graph API when configured, or displays your curated MongoDB posts below.
          </p>
        </div>
        <button type="button" onClick={load} className="btn-outline min-h-[38px] text-xs">
          <FontAwesomeIcon icon={faRotate} className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Compact API status link — all auth & credentials live in Platform Settings */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs ${
          tokenConfigured
            ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
            : "border-amber-200 bg-amber-50/70 text-amber-900"
        }`}
      >
        <span className="flex items-center gap-2 font-semibold">
          <FontAwesomeIcon
            icon={tokenConfigured ? faCircleCheck : faCircleInfo}
            className={`h-3.5 w-3.5 shrink-0 ${tokenConfigured ? "text-emerald-600" : "text-amber-600"}`}
            aria-hidden="true"
          />
          {tokenConfigured
            ? `Live Meta sync active for ${handle}${
                expiresAt ? ` · auto-refreshes before ${new Date(expiresAt).toLocaleDateString("en-IN")}` : ""
              }`
            : appConfigured
            ? "Instagram App keys saved — finish connecting in Platform Settings."
            : "Using manual curated feed. Connect Meta OAuth in Platform Settings for live auto-sync."}
        </span>
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full border border-current/20 bg-white px-3 py-1 text-[11px] font-bold text-navy hover:bg-peach hover:text-primary"
          >
            <FontAwesomeIcon icon={faGear} className="h-3 w-3" aria-hidden="true" />
            Configure in Settings
          </button>
        )}
      </div>

      {/* Live Synced Meta Preview Grid */}
      {livePreview.length > 0 && (
        <div className="card-vt p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-navy">Live Synced Posts from {handle} ({livePreview.length})</h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
              LIVE META SYNC
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {livePreview.map((post) => (
              <a
                key={post.id}
                href={post.permalink}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square overflow-hidden rounded-xl bg-[#f3f5fa]"
              >
                <img
                  src={post.image || "/images/figma/raw_20.png"}
                  alt={post.caption || "Instagram post"}
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Handle Config */}
      <div className="card-vt flex flex-col gap-3 p-5 sm:flex-row sm:items-end">
        <div className="flex-1 min-w-0">
          <label htmlFor="ig-handle" className="mb-1 block text-xs font-bold text-navy">
            Instagram Handle
          </label>
          <input
            id="ig-handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="@nimotravels"
            className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2 text-sm outline-none focus:border-primary"
          />
        </div>
        <button
          type="button"
          disabled={savingHandle}
          onClick={handleSaveHandle}
          className="btn-primary min-h-[40px] text-xs disabled:opacity-60"
        >
          {savingHandle ? "Saving..." : "Save Handle"}
        </button>
      </div>

      {/* Add / Edit Curated Post */}
      <form onSubmit={handleSubmit} className="card-vt space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-navy">
            {form.id ? "Edit Curated Post" : "Add Curated Post / Reel"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm({ ...EMPTY_FORM })}
              className="text-xs font-bold text-primary hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <ImageUploadField
          label="Post / Reel Cover Image"
          value={form.image}
          folder="destinations"
          targetWidth={1080}
          targetHeight={1080}
          showToast={showToast}
          onChange={(url) => setForm((f) => ({ ...f, image: url }))}
        />

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="mb-1 block font-bold text-navy">Instagram Post / Reel URL</label>
            <input
              value={form.permalink}
              onChange={(e) => setForm((f) => ({ ...f, permalink: e.target.value }))}
              placeholder="https://instagram.com/p/..."
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-navy">Media Type</label>
            <select
              value={form.mediaType}
              onChange={(e) =>
                setForm((f) => ({ ...f, mediaType: e.target.value as typeof form.mediaType }))
              }
              className="w-full rounded-xl border border-[#e3e6ee] bg-white px-3 py-2 outline-none focus:border-primary"
            >
              <option value="IMAGE">Image Post</option>
              <option value="VIDEO">Reel / Video</option>
              <option value="CAROUSEL_ALBUM">Carousel</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-bold text-navy">Likes</label>
              <input
                type="number"
                min={0}
                step={1}
                value={form.likes}
                onChange={(e) => setForm((f) => ({ ...f, likes: Math.round(Number(e.target.value) || 0) }))}
                className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-navy">Order</label>
              <input
                type="number"
                step={1}
                value={form.displayOrder}
                onChange={(e) => setForm((f) => ({ ...f, displayOrder: Math.round(Number(e.target.value) || 0) }))}
                className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="mb-1 block font-bold text-navy">Caption</label>
            <input
              value={form.caption}
              onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))}
              placeholder="Golden hour over Burj Khalifa skyline during our Dubai Highlights tour"
              className="w-full rounded-xl border border-[#e3e6ee] px-3 py-2 outline-none focus:border-primary"
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary min-h-[40px] text-xs disabled:opacity-60">
          <FontAwesomeIcon icon={faPlus} className="h-3 w-3" aria-hidden="true" />
          {saving ? "Saving..." : form.id ? "Update Post" : "Add to Feed"}
        </button>
      </form>

      {/* Posts Grid */}
      <div className="card-vt p-5">
        <h2 className="mb-4 text-sm font-bold text-navy">Curated Feed Posts ({posts.length})</h2>
        {loading ? (
          <TravelLoader compact label="Loading posts..." />
        ) : posts.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted">
            No curated posts saved yet. Until you add posts (or connect `INSTAGRAM_ACCESS_TOKEN`), the Home section displays a sleek default travel gallery.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {posts.map((post) => (
              <div key={post._id} className="overflow-hidden rounded-2xl border border-[#eceef4] bg-white">
                <div className="relative h-40 bg-[#f3f5fa]">
                  <img
                    src={post.image || "/images/figma/raw_20.png"}
                    alt={post.caption || "Instagram post"}
                    className={`h-full w-full object-cover ${post.isActive ? "" : "opacity-45 grayscale"}`}
                  />
                  {post.mediaType === "VIDEO" && (
                    <span className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white">
                      <FontAwesomeIcon icon={faPlay} className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                  {post.mediaType === "CAROUSEL_ALBUM" && (
                    <span className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white">
                      <FontAwesomeIcon icon={faClone} className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-3 text-xs">
                  <p className="line-clamp-2 font-medium text-navy">{post.caption || "Untitled post"}</p>
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1">
                      <FontAwesomeIcon icon={faHeart} className="h-2.5 w-2.5 text-[#ff5a79]" aria-hidden="true" />
                      {Number(post.likes) || 0}
                    </span>
                    <span>Order: {Number(post.displayOrder) || 0}</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleActive(post)}
                      className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                        post.isActive ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {post.isActive ? "Visible" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      aria-label="Edit Instagram post"
                      onClick={() =>
                        setForm({
                          id: String(post._id),
                          caption: String(post.caption ?? ""),
                          image: String(post.image ?? ""),
                          permalink: String(post.permalink ?? "https://instagram.com"),
                          mediaType: post.mediaType || "IMAGE",
                          likes: Number(post.likes) || 0,
                          displayOrder: Number(post.displayOrder) || 0,
                          isActive: post.isActive !== false,
                        })
                      }
                      className="rounded-lg border border-[#e3e6ee] p-1.5 text-navy hover:bg-peach"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete Instagram post"
                      onClick={() =>
                        onRequestDelete(post.caption || "Instagram post", async () => {
                          const res = await fetch(`/api/admin/instagram?id=${post._id}`, {
                            method: "DELETE",
                          });
                          if (res.ok) {
                            showToast("Post deleted");
                            await load();
                          } else {
                            showToast("Admin privileges required to delete", "error");
                          }
                        })
                      }
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
