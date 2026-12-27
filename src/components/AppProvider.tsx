"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { CurrencyCode } from "@/lib/utils";
import type { SessionUser } from "@/lib/auth";

interface AppContextValue {
  user: SessionUser | null;
  authLoading: boolean;
  setUser: (u: SessionUser | null) => void;
  refreshUser: () => Promise<void>;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  authModal: "login" | "signup" | null;
  openAuthModal: (mode: "login" | "signup") => void;
  closeAuthModal: () => void;
  enquiryOpen: boolean;
  enquiryDefaultDestination: string;
  openEnquiry: (destination?: string) => void;
  closeEnquiry: () => void;
  toast: { message: string; type: "success" | "error" } | null;
  showToast: (message: string, type?: "success" | "error") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currency, setCurrencyState] = useState<CurrencyCode>("INR");
  const [authModal, setAuthModal] = useState<"login" | "signup" | null>(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enquiryDefaultDestination, setEnquiryDefaultDestination] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const refreshUser = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
    const saved = localStorage.getItem("vt_currency") as CurrencyCode | null;
    if (saved) setCurrencyState(saved);
  }, []);

  const setCurrency = (c: CurrencyCode) => {
    setCurrencyState(c);
    localStorage.setItem("vt_currency", c);
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        setUser,
        refreshUser,
        currency,
        setCurrency,
        authModal,
        openAuthModal: (m) => setAuthModal(m),
        closeAuthModal: () => setAuthModal(null),
        enquiryOpen,
        enquiryDefaultDestination,
        openEnquiry: (dest = "") => {
          setEnquiryDefaultDestination(dest);
          setEnquiryOpen(true);
        },
        closeEnquiry: () => setEnquiryOpen(false),
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          className={`fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-lg transition ${
            toast.type === "success" ? "bg-[#0b1026]" : "bg-red-600"
          }`}
        >
          {toast.message}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
