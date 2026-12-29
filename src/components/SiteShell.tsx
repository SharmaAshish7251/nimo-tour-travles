"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowUp,
  faChevronRight,
  faWandMagicSparkles,
} from "@fortawesome/free-solid-svg-icons";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthModal } from "@/components/AuthModal";
import { AdvisorDrawer } from "@/components/AdvisorDrawer";
import { useApp } from "@/components/AppProvider";

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { enquiryOpen, enquiryDefaultDestination, closeEnquiry } = useApp();
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const isAdmin = pathname?.startsWith("/admin");
  const isAdvisorPage = pathname === "/advisor";
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 280);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (isAdmin) {
    return (
      <>
        {children}
        <AuthModal />
      </>
    );
  }

  const drawerOpen = aiChatOpen || enquiryOpen;

  const handleCloseDrawer = () => {
    setAiChatOpen(false);
    closeEnquiry();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      {!isAdvisorPage && <Footer />}
      <AuthModal />

      {/* Floating Utilities: Scroll-to-Top + Signature Ask NIMO AI Launcher */}
      {!isAdvisorPage && (
        <>
          <AdvisorDrawer
            open={drawerOpen}
            initialTab="chat"
            initialDestination={enquiryDefaultDestination}
            onClose={handleCloseDrawer}
          />

          {!drawerOpen && (
            <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2.5">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                aria-label="Scroll to top"
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-[#e3e6ee] bg-white/95 text-navy shadow-md backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary ${
                  showTop
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-2 opacity-0"
                }`}
              >
                <FontAwesomeIcon icon={faArrowUp} className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setAiChatOpen(true)}
                aria-label="Open NIMO AI Tour Advisor"
                className="group inline-flex min-h-[50px] items-center gap-2.5 rounded-full border border-white/15 bg-[#0b1026] py-1.5 pl-1.5 pr-4 text-left text-white shadow-[0_14px_38px_-10px_rgba(11,16,38,0.5)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:bg-[#111735] hover:shadow-[0_18px_42px_-10px_rgba(235,102,43,0.35)]"
              >
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#d4551d] via-[#eb662b] to-[#ff8b55] text-white shadow-inner">
                  <FontAwesomeIcon
                    icon={faWandMagicSparkles}
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0b1026]"
                  />
                </span>

                <span className="flex flex-col leading-tight">
                  <span className="text-[13px] font-bold tracking-tight text-white">
                    Ask NIMO AI
                  </span>
                  <span className="hidden text-[10px] font-medium text-white/60 sm:block">
                    Tour Advisor &middot; Live
                  </span>
                </span>

                <FontAwesomeIcon
                  icon={faChevronRight}
                  className="ml-0.5 hidden h-2.5 w-2.5 text-white/45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary sm:inline-block"
                  aria-hidden="true"
                />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

