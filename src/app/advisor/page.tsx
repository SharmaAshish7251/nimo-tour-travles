import type { Metadata } from "next";
import { AdvisorWorkspace } from "@/components/AdvisorWorkspace";

export const metadata: Metadata = {
  title: "NIMO AI Tour Advisor — Plan Your Trip",
  description:
    "Ask NIMO AI Tour Advisor about live NIMO-Travels packages, destinations, prices, FAQs, and custom trip quotes.",
};

export default function AdvisorPage() {
  return <AdvisorWorkspace />;
}
