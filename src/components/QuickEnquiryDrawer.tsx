"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark, faPaperPlane } from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";

export function QuickEnquiryDrawer() {
  const { enquiryOpen, enquiryDefaultDestination, closeEnquiry, user, showToast } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [destination, setDestination] = useState("");
  const [travelers, setTravelers] = useState("2");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setDestination(enquiryDefaultDestination);
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [enquiryDefaultDestination, user, enquiryOpen]);

  if (!enquiryOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "quick_enquiry",
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          destination,
          title: `Quick Enquiry — ${destination || "International Holiday"}`,
          pax: { adults: Number(travelers) || 2, children: 0, infants: 0, seniorCitizens: 0 },
          message,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Enquiry submitted! Ref: ${data.enquiry?.referenceCode}`);
        closeEnquiry();
        setMessage("");
      } else {
        showToast("Could not submit enquiry", "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-navy px-6 py-5 text-white">
          <div>
            <h3 className="text-lg font-bold">Quick Enquiry</h3>
            <p className="text-xs text-white/70">Get a custom quote in under 4 hours</p>
          </div>
          <button onClick={closeEnquiry} aria-label="Close quick enquiry" className="rounded-full p-1.5 hover:bg-white/10">
            <FontAwesomeIcon icon={faXmark} className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-6">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Your Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Phone / WhatsApp</label>
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Destination</label>
              <input required value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. Thailand" className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-700">Travelers</label>
              <input type="number" min={1} value={travelers} onChange={(e) => setTravelers(e.target.value)} className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-700">Trip Preferences</label>
            <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Travel dates, hotel preference, special occasions..." className="w-full rounded-xl border border-[#e3e6ee] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <FontAwesomeIcon icon={faPaperPlane} className="h-4 w-4" aria-hidden="true" />
            {submitting ? "Sending..." : "Request Free Quote"}
          </button>
        </form>
      </div>
    </div>
  );
}
