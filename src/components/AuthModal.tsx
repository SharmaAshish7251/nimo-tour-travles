"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";

export function AuthModal() {
  const router = useRouter();
  const pathname = usePathname();
  const { authModal, closeAuthModal, openAuthModal, setUser, showToast } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!authModal) return null;

  const isLogin = authModal === "login";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isLogin ? { email, password } : { name, email, password, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(String(data?.error || "Something went wrong"));
      } else {
        const signedInUser = data?.user ?? null;
        setUser(signedInUser);
        showToast(
          isLogin
            ? `Welcome back, ${signedInUser?.name || "Traveler"}!`
            : "Account created!"
        );
        closeAuthModal();
        const role = String(signedInUser?.role ?? "").toLowerCase();
        if (
          isLogin &&
          (role === "admin" || role === "agent") &&
          !pathname?.startsWith("/admin")
        ) {
          router.push("/admin");
        }
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2">
        <button
          onClick={closeAuthModal}
          className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-1.5 text-gray-600 shadow hover:text-black"
          aria-label="Close"
        >
          <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Left visual panel (Figma Login / Sign Up style) */}
        <div className="relative hidden md:block">
          <img
            src="/images/figma/raw_20.png"
            alt="Travel with NIMO-Travels"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/35 to-transparent p-8 flex flex-col justify-end text-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              NIMO-Travels
            </p>
            <h3 className="mt-1 text-2xl font-bold leading-snug">
              Discover the World, Effortlessly!
            </h3>
            <p className="mt-2 text-xs text-white/75">
              Save custom itineraries, access flight &amp; hotel vouchers, and chat with your travel expert.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8">
          <h2 className="text-2xl font-bold text-[#0b1026]">
            {isLogin ? "Welcome Back" : "Create Account"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {isLogin
              ? "Sign in to view your bookings and custom trips."
              : "Join 40,000+ travelers planning smarter holidays."}
          </p>

          {error && (
            <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {!isLogin && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ajay Khanna"
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            {!isLogin && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-700">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-3">
              {loading ? "Please wait..." : isLogin ? "Login" : "Sign Up"}
            </button>
          </form>

          {isLogin && (
            <div className="mt-4 rounded-xl bg-peach/70 p-3 text-[11px] text-[#5c3520]">
              <p className="font-semibold">Demo accounts (after npm run seed):</p>
              <p>Admin: admin@nimotravels.com / Admin@123</p>
              <p>Customer: ajay@example.com / User@123</p>
            </div>
          )}

          <p className="mt-5 text-center text-xs text-muted">
            {isLogin ? "New to NIMO-Travels?" : "Already have an account?"}{" "}
            <button
              onClick={() => openAuthModal(isLogin ? "signup" : "login")}
              className="font-semibold text-primary hover:underline"
            >
              {isLogin ? "Sign Up" : "Login"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
