"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLocationDot,
  faPenToSquare,
  faUser,
  faUsers,
  faGear,
  faPlus,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";
import type { CurrencyCode } from "@/lib/utils";

export default function MyProfilePage() {
  const { user, setUser, currency, setCurrency, openAuthModal, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<"info" | "travellers" | "preferences">("info");
  const [name, setName] = useState(user?.name || "Ajay Khanna");
  const [email, setEmail] = useState(user?.email || "ajay.khanna@nimotravels.com");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [location, setLocation] = useState("New Delhi, India");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar || "/images/figma/raw_13.jpeg");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [travellers, setTravellers] = useState([
    { fullName: "Ajay Khanna", type: "Adult", passport: "N8472910" },
    { fullName: "Meera Khanna", type: "Adult", passport: "N8472911" },
  ]);
  const [newName, setNewName] = useState("");
  const [newPassport, setNewPassport] = useState("");

  useEffect(() => {
    if (user?.name) setName(user.name);
    if (user?.email) setEmail(user.email);
    if (user?.avatar) setAvatarUrl(user.avatar);
  }, [user]);

  const handleAvatarUpload = async (file: File) => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Profile photo must be smaller than 2 MB.", "error");
      return;
    }
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/account/avatar", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) openAuthModal("login");
        showToast(data?.error || "Could not upload profile photo.", "error");
        return;
      }
      if (data?.avatar) setAvatarUrl(String(data.avatar));
      if (data?.user) setUser(data.user);
      showToast("Profile photo updated!");
    } catch {
      showToast("Network error uploading photo.", "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const addTraveller = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setTravellers((prev) => [
      ...prev,
      { fullName: newName.trim(), type: "Adult", passport: newPassport.trim() || "Pending" },
    ]);
    setNewName("");
    setNewPassport("");
    showToast("Saved traveller added!");
  };

  return (
    <div className="min-h-[80vh] bg-[#f8f9fc] pb-16">
      {/* Peach Hero Wash matching Figma 3513:1835 */}
      <div className="hero-wash relative border-b border-[#eceef4] pb-20 pt-8">
        <div className="container-vt flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-muted">
            My Account &gt; <strong className="text-navy">My Profile</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/account/bookings" className="rounded-full bg-white px-4 py-2 text-xs font-bold text-navy shadow-sm hover:text-primary">
              My Bookings
            </Link>
            <Link href="/account/enquiries" className="rounded-full bg-white px-4 py-2 text-xs font-bold text-navy shadow-sm hover:text-primary">
              My Enquiries
            </Link>
            <Link href="/account/profile" className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-white shadow-pill">
              My Profile
            </Link>
          </div>
        </div>
      </div>

      <div className="container-vt relative z-10 -mt-14">
        {/* Floating Profile Summary Card (matches exact Figma 3513:1835 top card) */}
        <div className="card-vt flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:items-end sm:p-8 sm:text-left">
          <div className="relative shrink-0">
            <img
              src={avatarUrl || user?.avatar || "/images/figma/raw_13.jpeg"}
              alt={name}
              className="h-24 w-24 rounded-full object-cover ring-4 ring-white shadow-md"
            />
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleAvatarUpload(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => {
                if (!user) {
                  openAuthModal("login");
                  return;
                }
                avatarInputRef.current?.click();
              }}
              aria-label="Upload profile photo"
              title="Upload JPG, PNG, or WebP (max 2 MB)"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-primary text-white shadow transition hover:bg-primary-hover disabled:opacity-60"
            >
              <FontAwesomeIcon
                icon={uploadingAvatar ? faSpinner : faPenToSquare}
                className={`h-3.5 w-3.5 ${uploadingAvatar ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold text-navy">{name}</h1>
            <p className="text-sm text-muted">{email}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600">
              <FontAwesomeIcon icon={faLocationDot} className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {location}
            </p>
          </div>
        </div>

        {/* Profile Tabs */}
        <div className="mt-6 flex gap-2 overflow-x-auto">
          {[
            { id: "info", label: "Personal Info", icon: faUser },
            { id: "travellers", label: "Saved Travellers", icon: faUsers },
            { id: "preferences", label: "Preferences", icon: faGear },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition ${
                activeTab === t.id
                  ? "bg-navy text-white"
                  : "border border-[#e3e6ee] bg-white text-navy hover:border-primary"
              }`}
            >
              <FontAwesomeIcon icon={t.icon} className="h-3.5 w-3.5" aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="card-vt mt-5 p-6 sm:p-8">
          {activeTab === "info" && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-navy">Personal Details</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy">Full Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy">Email Address</label>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy">Phone / WhatsApp</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-navy">City / Country</label>
                  <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                </div>
              </div>
              <button onClick={() => showToast("Profile details saved!")} className="btn-primary">
                Save Changes
              </button>
            </div>
          )}

          {activeTab === "travellers" && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-navy">Saved Travellers</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {travellers.map((tr, i) => (
                  <div key={i} className="rounded-2xl border border-[#eceef4] p-4">
                    <p className="font-bold text-navy">{tr.fullName}</p>
                    <p className="text-xs text-muted">{tr.type} • Passport: {tr.passport}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={addTraveller} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Traveller name" className="rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                <input value={newPassport} onChange={(e) => setNewPassport(e.target.value)} placeholder="Passport number" className="rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                <button type="submit" className="btn-primary">
                  <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" aria-hidden="true" /> Add Traveller
                </button>
              </form>
            </div>
          )}

          {activeTab === "preferences" && (
            <div className="max-w-sm space-y-4">
              <h2 className="text-lg font-bold text-navy">Display Preferences</h2>
              <div>
                <label className="mb-1 block text-xs font-bold text-navy">Preferred Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="AED">AED</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
              <button onClick={() => showToast("Preferences updated!")} className="btn-primary">
                Save Preferences
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
