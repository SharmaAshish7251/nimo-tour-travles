"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthModal } from "@/components/AuthModal";
import { QuickEnquiryDrawer } from "@/components/QuickEnquiryDrawer";
import { useApp } from "@/components/AppProvider";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { openEnquiry } = useApp();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return (
      <>
        {children}
        <AuthModal />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <AuthModal />
      <QuickEnquiryDrawer />

      {/* Exact Figma Floating Utilities: Scroll-to-Top + Quick Enquiry pill */}
      <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2.5">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#eceef4] bg-white shadow-lg transition hover:-translate-y-0.5"
        >
          <img src="/svg/figma/arrow_up.svg" alt="Top" className="h-4 w-4" />
        </button>
        <button
          onClick={() => openEnquiry()}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white shadow-pill transition hover:bg-primary-hover"
        >
          <img src="/svg/figma/quick_enquiry.svg" alt="" className="h-4 w-4 brightness-0 invert" />
          Quick Enquiry
        </button>
      </div>
    </div>
  );
}
