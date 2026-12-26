"use client";

import { useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone, faEnvelope, faCommentDots, faBuilding } from "@fortawesome/free-solid-svg-icons";
import { useApp } from "@/components/AppProvider";

const OFFICES = [
  {
    city: "Delhi",
    address: "Building No. 223, Patparganj Industrial Area, New Delhi - 110092 (India)",
    email: "info@vacaythrills.com",
    phone: "+91 12345 78901",
  },
  {
    city: "Bangalore",
    address: "No. 401, 2nd Floor, Prabhat Complex, Opp Bhumika Theater, K G Road, Bangalore - 560009",
    email: "info@vacaythrills.com",
    phone: "+91 12345 78901",
  },
  {
    city: "Mumbai",
    address: "Andheri West, Link Road Business Hub, Mumbai - 400053",
    email: "info@vacaythrills.com",
    phone: "+91 12345 78901",
  },
  {
    city: "Noida",
    address: "H - 173, Sector -63 Noida, Uttar Pradesh, Near Electronic City Metro - 201301",
    email: "info@vacaythrills.com",
    phone: "+91 12345 78901",
  },
];

export default function ContactPage() {
  const { showToast, openEnquiry } = useApp();
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "contact",
          customerName: form.name,
          customerEmail: form.email,
          customerPhone: form.phone,
          title: `Contact Inquiry — ${form.name}`,
          message: form.message,
        }),
      });
      showToast("Message sent! Our expert will reach out shortly.");
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch {
      showToast("Unable to send message right now.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white pb-16">
      {/* Hero Wash matching Figma contact_us.png */}
      <section className="hero-wash border-b border-[#eceef4] py-12">
        <div className="container-vt grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="text-xs text-muted">
              <Link href="/" className="hover:text-primary">Home</Link> &gt;{" "}
              <strong className="text-navy">Contact Us</strong>
            </p>
            <h1 className="mt-2 text-4xl font-extrabold text-navy sm:text-[44px]">Contact Us</h1>
            <p className="mt-2 max-w-xl text-sm text-gray-600">
              Reach out to us anytime, from anywhere — we&apos;re always here to help and look forward to assisting you.
            </p>

            {/* Inline Quick Contact Row */}
            <div className="mt-7 flex flex-wrap gap-6 sm:gap-10">
              <div className="flex items-start gap-2.5">
                <FontAwesomeIcon icon={faPhone} className="mt-1 h-4 w-4 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-navy">Call Us</p>
                  <p className="text-xs text-gray-600">+91 12345 78901</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <FontAwesomeIcon icon={faEnvelope} className="mt-1 h-4 w-4 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-navy">Email</p>
                  <p className="text-xs text-gray-600">info@vacaythrills.com</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <FontAwesomeIcon icon={faCommentDots} className="mt-1 h-4 w-4 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-navy">Unhappy Concerns</p>
                  <button
                    type="button"
                    onClick={() => openEnquiry("Support")}
                    className="text-xs font-semibold text-primary underline"
                  >
                    Chat with us
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Stacked Special Cards */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-1">
            {[
              { title: "Women's Special", sub: "120+ Tours • 1,350 Departures", img: "/images/figma/raw_12.jpeg", href: "/packages?theme=culture" },
              { title: "Senior's Special", sub: "85+ Tours • 960 Departures", img: "/images/figma/raw_11.png", href: "/packages?theme=family" },
            ].map((card) => (
              <Link key={card.title} href={card.href} className="relative h-28 overflow-hidden rounded-2xl shadow-card">
                <img src={card.img} alt={card.title} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-4 flex flex-col justify-end text-white">
                  <p className="text-sm font-bold">{card.title}</p>
                  <p className="text-[10px] text-white/80">{card.sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Our Offices Within India */}
      <section className="container-vt py-14">
        <h2 className="text-xl font-extrabold text-navy">Our Offices Within India</h2>
        <div className="mt-7 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {OFFICES.map((o) => (
            <div key={o.city} className="flex gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lavender text-navy">
                <FontAwesomeIcon icon={faBuilding} className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1 text-xs text-gray-600">
                <h3 className="text-sm font-bold text-navy">{o.city}</h3>
                <p className="leading-relaxed">{o.address}</p>
                <p><strong>Email Us:</strong> {o.email}</p>
                <p><strong>Call Us:</strong> {o.phone}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Orange-Bordered Contact Form Card matching Figma contact_us.png */}
        <div className="mt-14 rounded-3xl border border-primary/50 bg-white p-6 shadow-card sm:p-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-extrabold leading-snug text-navy sm:text-3xl">
                Get In Touch.<br />We Would Love To Hear From You!
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-gray-600">
                Tell us your requirement. Our travel expert will connect after understanding your exact trip plans.
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-navy">Name</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-[#dce0ea] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-navy">Email</label>
                  <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-[#dce0ea] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-navy">Contact Number</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-[#dce0ea] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-navy">Message</label>
                  <textarea required rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-lg border border-[#dce0ea] px-3.5 py-2.5 text-sm outline-none focus:border-primary" />
                </div>
              </div>
              <button type="submit" disabled={sending} className="btn-primary px-10 py-2.5">
                {sending ? "Submitting..." : "Submit"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
