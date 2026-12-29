"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleUser,
  faCamera,
  faFloppyDisk,
  faLock,
  faShieldHalved,
  faEye,
  faEyeSlash,
  faCopy,
  faCheck,
  faTrash,
  faClockRotateLeft,
  faCircleCheck,
  faRotateLeft,
  faKey,
  faUserShield,
} from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";
import { TravelLoader } from "@/components/TravelLoader";
import type { CurrencyCode } from "@/lib/utils";

interface Props {
  showToast: (msg: string, type?: "success" | "error") => void;
}

interface ProfileSnapshot {
  name: string;
  phone: string;
  preferredCurrency: CurrencyCode;
}

function scorePassword(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: "", color: "bg-[#e3e6ee]" };
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (pw.length >= 12) s += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s += 1;
  if (/\d/.test(pw)) s += 1;
  if (/[^A-Za-z0-9]/.test(pw)) s += 1;
  if (s <= 1) return { score: 25, label: "Weak", color: "bg-rose-500" };
  if (s === 2) return { score: 50, label: "Fair", color: "bg-amber-500" };
  if (s === 3 || s === 4) return { score: 78, label: "Good", color: "bg-blue-500" };
  return { score: 100, label: "Strong", color: "bg-emerald-500" };
}

export function AdminProfilePanel({ showToast }: Props) {
  const { user, setUser, setCurrency } = useApp();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [avatar, setAvatar] = useState("");
  const [role, setRole] = useState("admin");
  const [preferredCurrency, setPreferredCurrency] = useState<CurrencyCode>("INR");
  const [memberSince, setMemberSince] = useState("");
  const [savedSnap, setSavedSnap] = useState<ProfileSnapshot>({
    name: "",
    phone: "",
    preferredCurrency: "INR",
  });

  const [recentLogs, setRecentLogs] = useState<any[]>([]);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurPw, setShowCurPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showCfmPw, setShowCfmPw] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [pRes, aRes] = await Promise.all([
          fetch("/api/admin/profile", { cache: "no-store" }),
          fetch("/api/admin/audit", { cache: "no-store" }),
        ]);
        const pData = await pRes.json().catch(() => ({}));
        if (!pRes.ok) {
          showToast(pData?.error || "Could not load profile", "error");
          return;
        }
        const p = pData?.profile;
        if (!active || !p) return;
        const loadedName = String(p.name || "");
        const loadedEmail = String(p.email || "");
        const loadedPhone = String(p.phone || "");
        const loadedCurr = (p.preferredCurrency || "INR") as CurrencyCode;

        setName(loadedName);
        setEmail(loadedEmail);
        setPhone(loadedPhone);
        setAvatar(String(p.avatar || ""));
        setRole(String(p.role || "admin"));
        setPreferredCurrency(loadedCurr);
        setSavedSnap({ name: loadedName, phone: loadedPhone, preferredCurrency: loadedCurr });
        setMemberSince(
          p.createdAt
            ? new Date(p.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })
            : ""
        );

        if (aRes.ok) {
          const aData = await aRes.json().catch(() => ({}));
          const allLogs = Array.isArray(aData?.logs) ? aData.logs : [];
          const mine = allLogs.filter((l: any) => {
            const le = String(l?.actorEmail ?? "").toLowerCase();
            return loadedEmail && le === loadedEmail.toLowerCase();
          });
          setRecentLogs((mine.length > 0 ? mine : allLogs).slice(0, 6));
        }
      } catch {
        showToast("Network error loading profile", "error");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDirty =
    name.trim() !== savedSnap.name.trim() ||
    phone.trim() !== savedSnap.phone.trim() ||
    preferredCurrency !== savedSnap.preferredCurrency;

  const pwStrength = useMemo(() => scorePassword(newPassword), [newPassword]);
  const pwMatches = Boolean(confirmPassword) && newPassword === confirmPassword;

  const completionScore = useMemo(() => {
    let score = 40; // email + password
    if (name.trim()) score += 20;
    if (phone.trim()) score += 20;
    if (avatar) score += 20;
    return score;
  }, [name, phone, avatar]);

  const handleCopyEmail = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      showToast("Email copied!");
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      showToast("Could not copy email", "error");
    }
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Avatar must be under 2MB", "error");
      return;
    }
    setUploadingAvatar(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/account/avatar", { method: "POST", body: form });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Avatar upload failed", "error");
        return;
      }
      const url = String(d?.avatar || d?.url || "");
      if (url) {
        setAvatar(url);
        if (user) setUser({ ...user, avatar: url });
      }
      showToast("Profile photo updated!");
    } catch {
      showToast("Network error uploading photo", "error");
    } finally {
      setUploadingAvatar(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    setRemovingAvatar(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ removeAvatar: true }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Could not remove photo", "error");
        return;
      }
      setAvatar("");
      if (d?.user) setUser(d.user);
      showToast("Profile photo removed");
    } catch {
      showToast("Network error removing photo", "error");
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, preferredCurrency }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Failed to update profile", "error");
        return;
      }
      if (d?.user) setUser(d.user);
      setCurrency(preferredCurrency);
      setSavedSnap({
        name: String(d?.profile?.name ?? name).trim(),
        phone: String(d?.profile?.phone ?? phone).trim(),
        preferredCurrency,
      });
      showToast("Profile saved successfully!");
    } catch {
      showToast("Network error updating profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(d?.error || "Could not change password", "error");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password updated successfully!");
    } catch {
      showToast("Network error changing password", "error");
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="card-vt p-8">
        <TravelLoader compact label="Loading your profile..." />
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-5">
      {/* Navy Executive Hero Banner Card */}
      <div className="card-vt overflow-hidden">
        <div
          aria-hidden="true"
          className="h-1 bg-gradient-to-r from-primary via-[#ff8b55] to-primary"
        />
        <div className="bg-gradient-to-r from-[#0b1026] via-[#131b3c] to-[#1b2650] px-6 py-7 text-white sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex flex-wrap items-center gap-5">
              {/* Avatar + Actions */}
              <div className="relative">
                {avatar ? (
                  <img
                    src={avatar}
                    alt={name || "User avatar"}
                    className="h-24 w-24 rounded-full border-[3px] border-white/25 object-cover shadow-xl"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border-[3px] border-white/20 bg-primary/20 text-primary shadow-xl">
                    <FontAwesomeIcon icon={faCircleUser} className="h-12 w-12" aria-hidden="true" />
                  </div>
                )}
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileRef.current?.click()}
                  aria-label="Upload profile photo"
                  className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0b1026] bg-primary text-white shadow-md transition hover:scale-105 hover:bg-primary-hover disabled:opacity-60"
                >
                  <FontAwesomeIcon icon={faCamera} className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>

              {/* Identity */}
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight">{name || "Admin"}</h1>
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ff9f73]">
                    <FontAwesomeIcon icon={faShieldHalved} className="h-2.5 w-2.5" aria-hidden="true" />
                    {role}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    Active
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-white/75">
                  <span>{email}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    aria-label="Copy email address"
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/85 transition hover:bg-white/20"
                  >
                    <FontAwesomeIcon
                      icon={copiedEmail ? faCheck : faCopy}
                      className="h-2.5 w-2.5"
                      aria-hidden="true"
                    />
                    {copiedEmail ? "Copied" : "Copy"}
                  </button>
                </div>

                {memberSince && (
                  <p className="text-[11px] text-white/55">Member since {memberSince}</p>
                )}
              </div>
            </div>

            {avatar && (
              <button
                type="button"
                disabled={removingAvatar}
                onClick={() => void handleRemoveAvatar()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 text-[11px] font-semibold text-white/80 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-white disabled:opacity-50"
              >
                <FontAwesomeIcon icon={faTrash} className="h-3 w-3" aria-hidden="true" />
                {removingAvatar ? "Removing..." : "Remove Photo"}
              </button>
            )}
          </div>
        </div>

        {/* 3 Compact Summary Metrics */}
        <div className="grid grid-cols-1 divide-y divide-[#f0f2f7] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3 px-6 py-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-peach text-primary">
              <FontAwesomeIcon icon={faUserShield} className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Access Level</p>
              <p className="text-sm font-extrabold text-navy">
                {role === "admin" ? "Full Administrator" : "Travel Operations"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-6 py-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FontAwesomeIcon icon={faClockRotateLeft} className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Recent Actions</p>
              <p className="text-sm font-extrabold text-navy">{recentLogs.length} logged</p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-6 py-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <FontAwesomeIcon icon={faCircleCheck} className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted">
                <span>Profile Complete</span>
                <span className="text-emerald-700">{completionScore}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#eef0f6]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${completionScore}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Personal Info + Security */}
        <div className="space-y-5 lg:col-span-7">
          {/* Personal Information Form */}
          <form onSubmit={handleSaveProfile} className="card-vt space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-navy">Personal Details</h2>
                <p className="text-[11px] text-muted">
                  Updates reflect immediately in your top bar, replies &amp; audit logs.
                </p>
              </div>
              {isDirty && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                  Unsaved changes
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div>
                <label htmlFor="adm-prof-name" className="mb-1 block font-bold text-navy">
                  Full Name
                </label>
                <input
                  id="adm-prof-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="adm-prof-email" className="mb-1 block font-bold text-navy">
                  Email Address
                </label>
                <input
                  id="adm-prof-email"
                  value={email}
                  disabled
                  className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] bg-[#f8f9fc] px-3.5 text-muted"
                />
              </div>
              <div>
                <label htmlFor="adm-prof-phone" className="mb-1 block font-bold text-navy">
                  Phone Number
                </label>
                <input
                  id="adm-prof-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="adm-prof-curr" className="mb-1 block font-bold text-navy">
                  Preferred Currency
                </label>
                <select
                  id="adm-prof-curr"
                  value={preferredCurrency}
                  onChange={(e) => setPreferredCurrency(e.target.value as CurrencyCode)}
                  className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] bg-white px-3.5 outline-none focus:border-primary"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="AED">AED</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#f0f2f7] pt-4">
              {isDirty && (
                <button
                  type="button"
                  onClick={() => {
                    setName(savedSnap.name);
                    setPhone(savedSnap.phone);
                    setPreferredCurrency(savedSnap.preferredCurrency);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e3e6ee] px-4 text-xs font-bold text-navy hover:bg-[#f8f9fc]"
                >
                  <FontAwesomeIcon icon={faRotateLeft} className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              )}
              <button
                type="submit"
                disabled={savingProfile || !isDirty}
                className="btn-primary min-h-[40px] text-xs disabled:opacity-50"
              >
                <FontAwesomeIcon icon={faFloppyDisk} className="h-3.5 w-3.5" aria-hidden="true" />
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>

          {/* Security & Change Password */}
          <form onSubmit={handleChangePassword} className="card-vt space-y-4 p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white">
                <FontAwesomeIcon icon={faKey} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-navy">Password &amp; Security</h2>
                <p className="text-[11px] text-muted">Use a strong mix of letters, numbers &amp; symbols.</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="adm-pw-cur" className="mb-1 block font-bold text-navy">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    id="adm-pw-cur"
                    type={showCurPw ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 pr-10 outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    aria-label={showCurPw ? "Hide current password" : "Show current password"}
                    onClick={() => setShowCurPw((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
                  >
                    <FontAwesomeIcon icon={showCurPw ? faEyeSlash : faEye} className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="adm-pw-new" className="mb-1 block font-bold text-navy">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      id="adm-pw-new"
                      type={showNewPw ? "text" : "password"}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 pr-10 outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      aria-label={showNewPw ? "Hide new password" : "Show new password"}
                      onClick={() => setShowNewPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
                    >
                      <FontAwesomeIcon icon={showNewPw ? faEyeSlash : faEye} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="adm-pw-cfm" className="mb-1 block font-bold text-navy">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      id="adm-pw-cfm"
                      type={showCfmPw ? "text" : "password"}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="min-h-[40px] w-full rounded-xl border border-[#e3e6ee] px-3.5 pr-10 outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      aria-label={showCfmPw ? "Hide confirm password" : "Show confirm password"}
                      onClick={() => setShowCfmPw((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
                    >
                      <FontAwesomeIcon icon={showCfmPw ? faEyeSlash : faEye} className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Strength Meter */}
              {newPassword && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span className="text-muted">Password Strength</span>
                    <span className="text-navy">{pwStrength.label}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#eef0f6]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${pwStrength.color}`}
                      style={{ width: `${pwStrength.score}%` }}
                    />
                  </div>
                </div>
              )}

              {confirmPassword && (
                <p
                  className={`text-[11px] font-semibold ${
                    pwMatches ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  {pwMatches ? "Passwords match" : "Passwords do not match"}
                </p>
              )}
            </div>

            <div className="flex justify-end border-t border-[#f0f2f7] pt-4">
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-navy px-5 text-xs font-bold text-white transition hover:bg-navy-soft disabled:opacity-60"
              >
                <FontAwesomeIcon icon={faLock} className="h-3 w-3 text-primary" aria-hidden="true" />
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Recent Activity Timeline */}
        <div className="lg:col-span-5">
          <div className="card-vt h-full p-6">
            <div className="flex items-center justify-between border-b border-[#f0f2f7] pb-3.5">
              <h2 className="flex items-center gap-2 text-base font-bold text-navy">
                <FontAwesomeIcon icon={faClockRotateLeft} className="h-4 w-4 text-primary" aria-hidden="true" />
                Recent Activity
              </h2>
              <span className="rounded-full bg-[#f3f5fa] px-2.5 py-0.5 text-[10px] font-bold text-muted">
                Last {recentLogs.length}
              </span>
            </div>

            {recentLogs.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted">
                No activity logged for this account yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {recentLogs.map((log: any, idx: number) => (
                  <div
                    key={log._id || idx}
                    className="flex items-start gap-3 rounded-xl border border-[#f0f2f7] bg-[#fafbfe] p-3 text-xs"
                  >
                    <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-navy">
                        <span className="uppercase text-primary">{log.action}</span>{" "}
                        <span className="text-gray-700">{log.entity}</span>
                      </p>
                      {log.summary && (
                        <p className="mt-0.5 truncate text-[11px] text-muted">{log.summary}</p>
                      )}
                      <p className="mt-1 text-[10px] text-gray-400">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString("en-IN") : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
